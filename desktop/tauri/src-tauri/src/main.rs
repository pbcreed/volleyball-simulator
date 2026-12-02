// Tauri wrapper: opens the unchanged game/index.html in a desktop window using the
// system's own web engine (WebView2 on Windows, WebKit on Mac). Saves stay in localStorage.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    tauri::Builder::default()
        .run(tauri::generate_context!())
        .expect("error while running Volley Career");
}
