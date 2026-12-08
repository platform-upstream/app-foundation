package appicon_test

import (
	"net/http"

	"github.com/platform-upstream/app-foundation/appicon"
)

// An app list serves each app's icon under its own origin. The keys are the list's own (an
// ingress entry); only their Services inside the cluster are fetched. (Not run: no output.)
func Example() {
	services := map[string]string{
		"paper":   "http://web.paper.svc.cluster.local:8080",
		"finance": "http://finance.finance.svc.cluster.local",
	}
	icons, err := appicon.New(appicon.Options{
		Dir: "/data/icons",
		Resolve: func(key string) (string, bool) {
			base, ok := services[key]
			return base, ok
		},
	})
	if err != nil {
		panic(err)
	}
	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/v1/apps/{key}/icon", func(w http.ResponseWriter, r *http.Request) {
		icons.Serve(w, r, r.PathValue("key"))
	})
	_ = mux
}
