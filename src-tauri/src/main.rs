#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::Manager;
use tauri::async_runtime::spawn;
use tauri::api::process::Command as TauriCommand;

#[tauri::command]
async fn ping_backend() -> Result<String, String> {
    let resp = reqwest::get("http://127.0.0.1:8000/health")
        .await
        .map_err(|e| e.to_string())?;
    Ok(format!("backend status: {}", resp.status()))
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .setup(|app| {
            // Fire-and-forget: launch the packaged backend sidecar.
            let app_handle = app.handle();
            spawn(async move {
                if let Ok(mut cmd) = TauriCommand::new_sidecar("backend") {
                    let _ = cmd.spawn(&app_handle);
                } else {
                    eprintln!("Failed to spawn backend sidecar");
                }
            });

            let _ = app.get_webview_window("main");
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![ping_backend])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

