// Static file server for the Kaoto bridge single-page app.
//
// This replaces nginx so the runtime image can be ubi9-micro (6.9 MB) instead
// of ubi9/nginx-126 (110.8 MB). It is the same pattern the console plugin
// already uses, minus TLS: the bridge is reached over plain HTTP through the
// console proxy, not directly.
//
// Behaviour matches the nginx config it replaces: serve files from the static
// root, fall back to index.html for unknown paths (`try_files $uri $uri/
// /index.html`), and answer /health with a plain-text OK.
package main

import (
	"flag"
	"fmt"
	"log"
	"net/http"
	"os"
	"path"
	"path/filepath"
	"strings"
)

func main() {
	staticDir := flag.String("static-dir", "/opt/app-root/src", "directory containing the bridge static assets")
	port := flag.Int("port", 8080, "HTTP listen port")
	flag.Parse()

	if _, err := os.Stat(*staticDir); os.IsNotExist(err) {
		log.Fatalf("static directory %q does not exist", *staticDir)
	}

	index := filepath.Join(*staticDir, "index.html")
	if _, err := os.Stat(index); err != nil {
		log.Fatalf("index.html not found in %q: %v", *staticDir, err)
	}

	mux := http.NewServeMux()

	// Set Content-Type once. The nginx config this replaces used `add_header`,
	// which appends rather than replaces, so /health answered with two
	// Content-Type headers.
	mux.HandleFunc("/health", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "text/plain")
		w.WriteHeader(http.StatusOK)
		fmt.Fprint(w, "OK")
	})

	fs := http.FileServer(http.Dir(*staticDir))

	mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		// path.Clean, not filepath.Clean: this is a URL path, and on Windows
		// the filepath variant would rewrite the separators. Cleaning a
		// rooted path cannot escape, and filepath.Join then maps it to disk.
		clean := path.Clean("/" + strings.TrimPrefix(r.URL.Path, "/"))

		if info, err := os.Stat(filepath.Join(*staticDir, filepath.FromSlash(clean))); err == nil && !info.IsDir() {
			fs.ServeHTTP(w, r)
			return
		}

		// SPA fallback. no-cache on the shell only, so a redeploy is picked up
		// immediately; the hashed asset filenames make the rest safe to cache.
		w.Header().Set("Cache-Control", "no-cache")
		http.ServeFile(w, r, index)
	})

	addr := fmt.Sprintf(":%d", *port)
	log.Printf("kaoto-bridge serving %s on http://0.0.0.0%s", *staticDir, addr)
	if err := http.ListenAndServe(addr, mux); err != nil {
		log.Fatalf("server error: %v", err)
	}
}
