package screens

import "github.com/DorsazWilliam/sor-framework-poc/kernel"

var _ = kernel.Declare(func(r *kernel.Registry) {
	r.Screen(kernel.Screen{ID: "accounting", Group: "system", Icon: "arrow-sync", Views: []string{"connection"}, Table: "connection",
		Commands: []string{"connection.pull"},
		Children: []kernel.Screen{{ID: "connection_delivery", Views: []string{"connection_delivery"}, Commands: []string{"delivery.retry"},
			Link: map[string]string{"connection_id": "id"}, Wrap: &kernel.Wrap{Sort: []kernel.Sort{{Col: "id", Dir: "desc"}}}}}})
})
