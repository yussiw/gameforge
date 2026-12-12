package main

import (
	"bytes"
	"encoding/json"
	"hash/crc32"
	"net/url"
	"os"
	"os/exec"
	"path/filepath"
	"strconv"
)

func main() {
	self, _ := os.Executable()
	data, _ := os.ReadFile(self)
	mark := []byte("\n__CATSCRIPT__\n")
	i := bytes.LastIndex(data, mark)
	if i < 0 {
		return
	}
	parts := bytes.SplitN(data[i+len(mark):], []byte("\n"), 2)
	if len(parts) < 2 {
		return
	}
	var c struct {
		W, H       int
		Fullscreen bool
		Pkg        string
	}
	json.Unmarshal(parts[0], &c)
	dir := filepath.Join(os.Getenv("LOCALAPPDATA"), "CatScript", strconv.Itoa(int(crc32.ChecksumIEEE([]byte(c.Pkg)))))
	os.MkdirAll(dir, 0755)
	page := filepath.Join(dir, "game.html")
	os.WriteFile(page, parts[1], 0644)
	link := (&url.URL{Scheme: "file", Path: "/" + filepath.ToSlash(page)}).String()
	args := []string{"--app=" + link, "--user-data-dir=" + filepath.Join(dir, "profile"), "--no-first-run",
		"--window-size=" + strconv.Itoa(c.W) + "," + strconv.Itoa(c.H+40)}
	if c.Fullscreen {
		args = append(args, "--start-fullscreen")
	}
	for _, env := range []string{"ProgramFiles(x86)", "ProgramFiles"} {
		edge := filepath.Join(os.Getenv(env), "Microsoft", "Edge", "Application", "msedge.exe")
		if _, err := os.Stat(edge); err == nil {
			exec.Command(edge, args...).Start()
			return
		}
	}
	exec.Command("rundll32", "url.dll,FileProtocolHandler", page).Start()
}
