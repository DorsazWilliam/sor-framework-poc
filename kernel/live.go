package kernel

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"log/slog"
	"slices"
	"strconv"
	"strings"
	"sync"
	"time"

	"go.opentelemetry.io/otel/attribute"
	"go.opentelemetry.io/otel/metric"
)

// ringSize is how many live keys the hub keeps: a reader further behind than that reads a reset.
const ringSize = 1024

// hub keeps the last live keys of this instance, numbered, for the reads that follow them. It holds no state
// per reader: a reader holds its cursor.
type hub struct {
	mu    sync.Mutex
	epoch string        // names this instance and its LISTEN connection; a cursor of another epoch reads a reset
	next  uint64        // number of the next key
	ring  []liveEntry   // the last keys, ring[seq % ringSize]
	wake  chan struct{} // closed and replaced on every key and every new epoch
}

type liveEntry struct {
	anchor *AnchorDecl
	a      []int64
	out    json.RawMessage
}

type liveKey struct {
	T   string  `json:"t"`
	IDs []int64 `json:"ids,omitempty"`
	A   []int64 `json:"a,omitempty"`
	C   string  `json:"c"`
	E   string  `json:"e"`
}

// LivePage is one read of the live keys: the keys after the cursor visible to the reader, the cursor to read
// from next, and Reset when keys may have been missed since the cursor (none given, another epoch, or older than
// the ring): the reader then revalidates everything.
type LivePage struct {
	Cursor string            `json:"cursor"`
	Keys   []json.RawMessage `json:"keys"`
	Reset  bool              `json:"reset"`
}

// newEpoch starts a new epoch: every cursor read so far reads a reset; h.mu is held.
func (h *hub) newEpoch() {
	b := make([]byte, 8)
	rand.Read(b)
	h.epoch, h.ring = hex.EncodeToString(b), make([]liveEntry, ringSize)
	h.signal()
}

// signal wakes the waiting reads; h.mu is held.
func (h *hub) signal() {
	if h.wake != nil {
		close(h.wake)
	}
	h.wake = make(chan struct{})
}

// Live returns the live keys visible to p after the cursor; when there are none, it waits for one until ctx ends.
func (k *Kernel) Live(ctx context.Context, p *Principal, cursor string) LivePage {
	h := &k.hub
	for {
		h.mu.Lock()
		if h.epoch == "" {
			h.newEpoch()
		}
		page := LivePage{Cursor: fmt.Sprintf("%s.%d", h.epoch, h.next), Keys: []json.RawMessage{}}
		epoch, s, _ := strings.Cut(cursor, ".")
		seq, err := strconv.ParseUint(s, 10, 64)
		if epoch != h.epoch || err != nil || seq > h.next || h.next-seq > ringSize {
			page.Reset = true
			h.mu.Unlock()
			return page
		}
		for ; seq < h.next; seq++ {
			if e := h.ring[seq%ringSize]; e.anchor == nil || slices.ContainsFunc(e.a, func(a int64) bool { return slices.Contains(p.reach(e.anchor, ""), a) }) {
				page.Keys = append(page.Keys, e.out)
			}
		}
		wake := h.wake
		h.mu.Unlock()
		if len(page.Keys) > 0 {
			return page
		}
		cursor = page.Cursor
		select {
		case <-ctx.Done():
			return page
		case <-wake:
		}
	}
}

func (k *Kernel) publish(payload string) {
	var key liveKey
	if err := json.Unmarshal([]byte(payload), &key); err != nil {
		return
	}
	var anchor *AnchorDecl
	if t := k.tables[key.T]; t != nil {
		anchor = t.Anchor
	}
	out, _ := json.Marshal(struct {
		T   string  `json:"t"`
		IDs []int64 `json:"ids,omitempty"`
		C   string  `json:"c"`
		E   string  `json:"e"`
	}{key.T, key.IDs, key.C, key.E})
	liveKeys.Add(context.Background(), 1, metric.WithAttributes(attribute.String("sor.name", "command "+key.C)))
	h := &k.hub
	h.mu.Lock()
	defer h.mu.Unlock()
	if h.epoch == "" {
		h.newEpoch()
	}
	h.ring[h.next%ringSize] = liveEntry{anchor: anchor, a: key.A, out: out}
	h.next++
	h.signal()
}

// Listen holds one LISTEN connection and publishes every sor_live notification until ctx ends.
func (k *Kernel) Listen(ctx context.Context) {
	again := false
	for ctx.Err() == nil {
		if err := k.listen(ctx, &again); err != nil && ctx.Err() == nil {
			slog.ErrorContext(ctx, "live listener", "err", err)
			time.Sleep(time.Second)
		}
	}
}

// listen LISTENs on one connection; on a re-listen (again), keys may have been missed meanwhile, so a new epoch
// starts and every reader resets.
func (k *Kernel) listen(ctx context.Context, again *bool) error {
	conn, err := k.Pool.Acquire(ctx)
	if err != nil {
		return err
	}
	defer conn.Release()
	if _, err := conn.Exec(ctx, "listen sor_live"); err != nil {
		return err
	}
	if *again {
		k.hub.mu.Lock()
		k.hub.newEpoch()
		k.hub.mu.Unlock()
	}
	*again = true
	defer conn.Exec(context.WithoutCancel(ctx), "unlisten sor_live")
	for {
		n, err := conn.Conn().WaitForNotification(ctx)
		if err != nil {
			return err
		}
		k.publish(n.Payload)
	}
}
