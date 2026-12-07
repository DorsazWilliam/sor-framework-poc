// Command fakeacct is an in-memory accounting server for local development (package server), on $LISTEN_ADDR
// (default :8070) with the bearer secret $ACCT_SECRET.
package main

import (
	"cmp"
	"log"
	"net/http"
	"os"

	"github.com/DorsazWilliam/sor-framework-poc/cmd/fakeacct/server"
)

func main() {
	secret := os.Getenv("ACCT_SECRET")
	if secret == "" {
		log.Fatal("ACCT_SECRET is required")
	}
	addr := cmp.Or(os.Getenv("LISTEN_ADDR"), ":8070")
	log.Printf("fakeacct listening on %s", addr)
	log.Fatal(http.ListenAndServe(addr, server.Handler(secret)))
}
