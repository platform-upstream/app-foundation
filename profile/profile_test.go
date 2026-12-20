package profile

import (
	"bytes"
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"testing"
	"time"

	"github.com/platform-upstream/app-foundation/access"
	"github.com/platform-upstream/app-foundation/identity"
	"github.com/platform-upstream/app-foundation/sqlite"
)

type photos map[string][]byte

func (p photos) Photo(_ context.Context, person identity.Person) ([]byte, error) {
	if b, ok := p[person.ID]; ok {
		return b, nil
	}
	return nil, identity.ErrUnknown
}

var (
	alice = identity.Person{ID: "alice", Name: "Alice", Group: "owners", Emails: []string{"alice@example.org"}, Role: "owner",
		PictureURL: "/internal/v1/people/alice/photo?v=7", ActsFor: []string{"emma"},
		Spaces: []identity.Space{{Kind: identity.SpacePerson, ID: "alice"}, {Kind: identity.SpaceFamily, ID: "home"}}}
	emma = identity.Person{ID: "emma", Name: "Emma", Group: "kids", Kid: true, Role: "member", Spaces: []identity.Space{{Kind: identity.SpacePerson, ID: "emma"}}}
)

func setup(t *testing.T) *Handler {
	t.Helper()
	db, err := sqlite.Open(context.Background(), filepath.Join(t.TempDir(), "app.sqlite"), sqlite.Options{})
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = db.Close() })
	return New(db, photos{"alice": []byte("jpeg")}, "/api/me")
}

func do(h http.Handler, actor, person identity.Person, method, path string, body any) *httptest.ResponseRecorder {
	var b []byte
	if body != nil {
		b, _ = json.Marshal(body)
	}
	req := httptest.NewRequest(method, path, bytes.NewReader(b))
	req.Header.Set("Content-Type", "application/json")
	req = req.WithContext(identity.NewContext(req.Context(), actor, person))
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	return rec
}

func TestMeAndPhoto(t *testing.T) {
	h := setup(t)
	rec := do(h, alice, alice, http.MethodGet, "/api/me", nil)
	var m Me
	if err := json.Unmarshal(rec.Body.Bytes(), &m); err != nil || rec.Code != 200 {
		t.Fatalf("%d %s", rec.Code, rec.Body.String())
	}
	if m.Photo != "/api/me/photo?v=7" || m.Email != "alice@example.org" || len(m.Spaces) != 2 || m.Settings.Language != "" || m.Actor != nil {
		t.Fatalf("me %+v", m)
	}
	if rec := do(h, alice, alice, http.MethodGet, "/api/me/photo?v=7", nil); rec.Code != 200 || rec.Body.String() != "jpeg" || rec.Header().Get("Cache-Control") != "private, max-age=86400" {
		t.Fatalf("photo %d %v", rec.Code, rec.Header())
	}
	// Acting for a kid: the kid's profile, the adult as actor, no photo of the kid.
	rec = do(h, alice, emma, http.MethodGet, "/api/me", nil)
	_ = json.Unmarshal(rec.Body.Bytes(), &m)
	if m.ID != "emma" || m.Actor == nil || m.Actor.ID != "alice" || m.Photo != "" {
		t.Fatalf("acting %+v", m)
	}
	if rec := do(h, alice, emma, http.MethodGet, "/api/me/photo", nil); rec.Code != 404 {
		t.Fatalf("kid photo %d", rec.Code)
	}
}

func TestSettingsArePerPerson(t *testing.T) {
	h := setup(t)
	for _, c := range []struct {
		body any
		code int
	}{
		{map[string]any{"language": "de", "extra": map[string]any{"theme": "dark", "startPage": "/list"}}, 200},
		{map[string]any{"language": "fr"}, 400},
		{map[string]any{"language": "en", "extra": map[string]any{"Bad Key": 1}}, 400},
		{map[string]any{"language": "en", "unknown": true}, 400},
	} {
		if rec := do(h, alice, alice, http.MethodPut, "/api/me/settings", c.body); rec.Code != c.code {
			t.Errorf("%v: %d %s", c.body, rec.Code, rec.Body.String())
		}
	}
	s, _ := h.Get(context.Background(), "alice")
	if s.Language != "de" || string(s.Extra["theme"]) != `"dark"` {
		t.Fatalf("alice %+v", s)
	}
	// Acting for emma writes emma's settings, never alice's.
	do(h, alice, emma, http.MethodPut, "/api/me/settings", map[string]any{"language": "en"})
	if s, _ := h.Get(context.Background(), "alice"); s.Language != "de" {
		t.Fatalf("alice changed: %+v", s)
	}
	if s, _ := h.Get(context.Background(), "emma"); s.Language != "en" {
		t.Fatalf("emma %+v", s)
	}
	// Without a person (no identity middleware): refused.
	req := httptest.NewRequest(http.MethodGet, "/api/me", nil)
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	if rec.Code != 401 {
		t.Fatalf("no person %d", rec.Code)
	}
}

type dir map[string]identity.Person

func (d dir) ByEmail(_ context.Context, e string) (identity.Person, error) {
	if p, ok := d[e]; ok {
		return p, nil
	}
	return identity.Person{}, identity.ErrUnknown
}
func (d dir) ByID(context.Context, string) (identity.Person, error) {
	return identity.Person{}, identity.ErrUnknown
}

// Apps without identity.Middleware: the directory person by the Access e-mail, else one named
// after the e-mail; nobody without an Access caller.
func TestLookupByAccessEmail(t *testing.T) {
	h := setup(t).Lookup(dir{"alice@example.org": alice}).FromAccess()
	get := func(c *access.Caller) *httptest.ResponseRecorder {
		req := httptest.NewRequest(http.MethodGet, "/api/me", nil)
		if c != nil {
			req = req.WithContext(access.NewContext(req.Context(), *c))
		}
		rec := httptest.NewRecorder()
		h.ServeHTTP(rec, req)
		return rec
	}
	var m Me
	_ = json.Unmarshal(get(&access.Caller{Subject: "s", Email: "Alice@Example.org", Expires: time.Date(2026, 12, 24, 8, 0, 0, 0, time.UTC)}).Body.Bytes(), &m)
	if m.ID != "alice" || m.Photo == "" || m.SessionExpires != "2026-12-24T08:00:00Z" {
		t.Fatalf("alice %+v", m)
	}
	m = Me{}
	_ = json.Unmarshal(get(&access.Caller{Subject: "s", Email: "bob@example.org"}).Body.Bytes(), &m)
	if m.ID != "bob@example.org" || m.Name != "bob" || m.Photo != "" {
		t.Fatalf("bob %+v", m)
	}
	if rec := get(nil); rec.Code != 401 {
		t.Fatalf("no caller %d", rec.Code)
	}
	// Without FromAccess and Lookup, only identity.Middleware's person counts.
	if rec := httptest.NewRecorder(); true {
		req := httptest.NewRequest(http.MethodGet, "/api/me", nil)
		req = req.WithContext(access.NewContext(req.Context(), access.Caller{Subject: "s", Email: "bob@example.org"}))
		setup(t).ServeHTTP(rec, req)
		if rec.Code != 401 {
			t.Fatalf("plain handler served an Access caller: %d", rec.Code)
		}
	}
}

type lister map[string][]identity.App

func (l lister) Apps(_ context.Context, id string) ([]identity.App, error) {
	if a, ok := l[id]; ok {
		return a, nil
	}
	return nil, identity.ErrUnknown
}

// The menu's app list is the signed-in adult's, also while acting for a kid; [] without a list.
func TestOtherApps(t *testing.T) {
	cook := []identity.App{{Key: "cook", Name: "Cook", URL: "https://cook.example.org/"}}
	h := setup(t).Apps(lister{"alice": cook})
	read := func(rec *httptest.ResponseRecorder) []identity.App {
		var out []identity.App
		if rec.Code != 200 || json.Unmarshal(rec.Body.Bytes(), &out) != nil {
			t.Fatalf("%d %s", rec.Code, rec.Body.String())
		}
		return out
	}
	if got := read(do(h, alice, alice, http.MethodGet, "/api/me/apps", nil)); len(got) != 1 || got[0].Key != "cook" {
		t.Fatalf("alice %+v", got)
	}
	if got := read(do(h, alice, emma, http.MethodGet, "/api/me/apps", nil)); len(got) != 1 {
		t.Fatalf("alice for emma %+v", got)
	}
	if got := read(do(setup(t), alice, alice, http.MethodGet, "/api/me/apps", nil)); got == nil || len(got) != 0 {
		t.Fatalf("no lister %+v", got)
	}
}

type byID map[string]identity.Person

func (d byID) ByEmail(context.Context, string) (identity.Person, error) {
	return identity.Person{}, identity.ErrUnknown
}
func (d byID) ByID(_ context.Context, id string) (identity.Person, error) {
	if p, ok := d[id]; ok {
		return p, nil
	}
	if id == "down" {
		return identity.Person{}, identity.ErrUnavailable
	}
	return identity.Person{}, identity.ErrUnknown
}

// F171: a listed Access service token reads the profile of the person it is mapped to (profile,
// photo, apps, settings), never writes; an unlisted token gets nothing.
func TestServiceTokensReadOnly(t *testing.T) {
	call := func(h http.Handler, c access.Caller, method, path string, body any) *httptest.ResponseRecorder {
		var b []byte
		if body != nil {
			b, _ = json.Marshal(body)
		}
		req := httptest.NewRequest(method, path, bytes.NewReader(b))
		req.Header.Set("Content-Type", "application/json")
		req = req.WithContext(access.NewContext(req.Context(), c))
		rec := httptest.NewRecorder()
		h.ServeHTTP(rec, req)
		return rec
	}
	agent := access.Caller{ServiceToken: "agent.access"}
	for name, h := range map[string]*Handler{
		"with lookup":      setup(t).Lookup(byID{"alice": alice}).FromAccess(),
		"identity only":    setup(t),
		"no ServiceTokens": setup(t).Lookup(byID{"alice": alice}).FromAccess(),
	} {
		t.Run(name, func(t *testing.T) {
			if name != "no ServiceTokens" {
				h.ServiceTokens = map[string]string{"agent.access": "alice"}
			}
			// Alice's own settings, written by her
			if rec := do(h, alice, alice, http.MethodPut, "/api/me/settings", Settings{Language: "en"}); rec.Code != 200 {
				t.Fatalf("alice put %d", rec.Code)
			}
			rec := call(h, agent, http.MethodGet, "/api/me", nil)
			if name == "no ServiceTokens" {
				if rec.Code != 401 {
					t.Fatalf("a token without ServiceTokens: %d", rec.Code)
				}
				return
			}
			var m Me
			if err := json.Unmarshal(rec.Body.Bytes(), &m); err != nil || rec.Code != 200 || m.ID != "alice" || m.Settings.Language != "en" {
				t.Fatalf("token read %d %s", rec.Code, rec.Body.String())
			}
			if name == "with lookup" {
				if m.Name != "Alice" || m.Photo == "" {
					t.Fatalf("directory person %+v", m)
				}
				if rec := call(h, agent, http.MethodGet, "/api/me/photo", nil); rec.Code != 200 || rec.Body.String() != "jpeg" {
					t.Fatalf("photo %d", rec.Code)
				}
			} else if m.Name != "alice" || m.Photo != "" {
				t.Fatalf("without lookup: named after the id %+v", m)
			}
			if rec := call(h, agent, http.MethodGet, "/api/me/settings", nil); rec.Code != 200 {
				t.Fatalf("settings get %d", rec.Code)
			}
			if rec := call(h, agent, http.MethodGet, "/api/me/apps", nil); rec.Code != 200 {
				t.Fatalf("apps %d", rec.Code)
			}
			// Writing stays forbidden, the stored settings unchanged
			for _, method := range []string{http.MethodPut, http.MethodPost, http.MethodDelete, http.MethodPatch} {
				if rec := call(h, agent, method, "/api/me/settings", Settings{Language: "de"}); rec.Code != http.StatusForbidden {
					t.Fatalf("token %s: %d", method, rec.Code)
				}
			}
			if s, err := h.Get(context.Background(), "alice"); err != nil || s.Language != "en" {
				t.Fatalf("settings changed by a token: %+v %v", s, err)
			}
			// An unlisted token, and a listed one mapped to nobody
			if rec := call(h, access.Caller{ServiceToken: "other"}, http.MethodGet, "/api/me", nil); rec.Code != 401 {
				t.Fatalf("unlisted token %d", rec.Code)
			}
			h.ServiceTokens["empty"] = ""
			if rec := call(h, access.Caller{ServiceToken: "empty"}, http.MethodGet, "/api/me", nil); rec.Code != 401 {
				t.Fatalf("token for no one %d", rec.Code)
			}
			if name == "with lookup" {
				// A person directory does not know: refused; directory down: named after the id
				h.ServiceTokens["gone"], h.ServiceTokens["later"] = "olga", "down"
				if rec := call(h, access.Caller{ServiceToken: "gone"}, http.MethodGet, "/api/me", nil); rec.Code != 401 {
					t.Fatalf("token for a person directory does not know %d", rec.Code)
				}
				if rec := call(h, access.Caller{ServiceToken: "later"}, http.MethodGet, "/api/me", nil); rec.Code != 200 {
					t.Fatalf("token while directory is down %d", rec.Code)
				}
			}
		})
	}
	// Behind identity.Middleware with its own ServiceTokens the person is already resolved: the
	// token still only reads
	h := setup(t)
	req := httptest.NewRequest(http.MethodPut, "/api/me/settings", bytes.NewReader([]byte(`{"language":"de"}`)))
	req = req.WithContext(identity.NewContext(access.NewContext(req.Context(), agent), alice, alice))
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	if rec.Code != http.StatusForbidden {
		t.Fatalf("identity-resolved token put %d", rec.Code)
	}
	req = httptest.NewRequest(http.MethodGet, "/api/me", nil)
	req = req.WithContext(identity.NewContext(access.NewContext(req.Context(), agent), alice, alice))
	rec = httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	if rec.Code != 200 {
		t.Fatalf("identity-resolved token get %d", rec.Code)
	}
	// Through identity.Middleware the token's person may act for a kid (X-Act-For): the token
	// still reads only its own person
	req = httptest.NewRequest(http.MethodGet, "/api/me", nil)
	req = req.WithContext(identity.NewContext(access.NewContext(req.Context(), agent), alice, emma))
	rec = httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	if rec.Code != http.StatusForbidden {
		t.Fatalf("token acting for a kid %d", rec.Code)
	}
	// Only GET: any other method of a token, HEAD included, is refused
	req = httptest.NewRequest(http.MethodHead, "/api/me/settings", nil)
	req = req.WithContext(access.NewContext(req.Context(), agent))
	rec = httptest.NewRecorder()
	h.ServiceTokens = map[string]string{"agent.access": "alice"}
	h.ServeHTTP(rec, req)
	if rec.Code != http.StatusForbidden {
		t.Fatalf("token HEAD %d", rec.Code)
	}
}
