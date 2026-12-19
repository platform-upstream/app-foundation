package identity

import (
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/platform-upstream/app-foundation/access"
	"github.com/platform-upstream/app-foundation/demo"
)

func TestDemoCaller(t *testing.T) {
	var got Person
	h := Middleware(nil, Options{})(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		got, _ = From(r.Context())
	}))
	req := func() *http.Request {
		r := httptest.NewRequest("GET", "/api/x", nil)
		return r.WithContext(access.NewContext(r.Context(), access.Caller{Demo: true, Subject: demo.Subject, Email: demo.Email}))
	}
	t.Setenv(demo.EnvDemo, "1")
	w := httptest.NewRecorder()
	h.ServeHTTP(w, req())
	if got.ID != demo.Subject || got.Role != "owner" || len(got.FamilySpaces()) != 1 {
		t.Fatalf("demo person: %+v (%d)", got, w.Code)
	}
	t.Setenv(demo.EnvDemo, "")
	got = Person{}
	w = httptest.NewRecorder()
	h.ServeHTTP(w, req())
	if w.Code != http.StatusUnauthorized || got.ID != "" {
		t.Fatalf("a demo caller outside demo mode passed: %d %+v", w.Code, got)
	}
}
