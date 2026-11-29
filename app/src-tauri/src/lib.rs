#[cfg(target_os = "linux")]
fn install_pinch_zoom(app: &tauri::App) {
  use gtk::prelude::*;
  use std::cell::Cell;
  use std::rc::Rc;
  use tauri::Manager;
  use webkit2gtk::WebViewExt;

  let Some(window) = app.get_webview_window("main") else {
    log::warn!("pinch zoom: main webview window not found");
    return;
  };

  let result = window.with_webview(|webview| {
    let view = webview.inner();

    // WebKitGTK handles trackpad pinch as a native page zoom. JavaScript
    // preventDefault cannot stop it, so remove the built-in gesture handlers
    // and forward the scale to the React Flow canvas instead.
    let removed_native_zoom = unsafe {
      if let Some(data) = view.data::<gtk::GestureZoom>("wk-view-zoom-gesture") {
        gtk::glib::gobject_ffi::g_signal_handlers_destroy(data.as_ptr().cast());
        true
      } else {
        false
      }
    };
    if !removed_native_zoom {
      log::warn!("pinch zoom: WebKit native zoom gesture was not found");
    }

    let gesture = gtk::GestureZoom::new(&view);
    gesture.set_propagation_phase(gtk::PropagationPhase::Capture);

    let last_scale = Rc::new(Cell::new(1.0_f64));
    {
      let last_scale = Rc::clone(&last_scale);
      gesture.connect_begin(move |_gesture, _sequence| {
        last_scale.set(1.0);
      });
    }
    {
      let last_scale = Rc::clone(&last_scale);
      let view = view.clone();
      gesture.connect_scale_changed(move |gesture, scale| {
        let previous = last_scale.replace(scale);
        if !scale.is_finite() || scale <= 0.0 || previous <= 0.0 {
          return;
        }
        let factor = scale / previous;
        if !factor.is_finite() || (factor - 1.0).abs() < 0.0005 {
          return;
        }
        let (x, y) = gesture.bounding_box_center().unwrap_or((0.0, 0.0));
        let script = format!(
          "window.__erdPinchZoom && window.__erdPinchZoom({factor:.6}, {x:.3}, {y:.3});"
        );
        view.evaluate_javascript(&script, None, None, None::<&gtk::gio::Cancellable>, |_| {});
      });
    }
  });

  if let Err(error) = result {
    log::warn!("pinch zoom setup failed: {error}");
  }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .plugin(tauri_plugin_dialog::init())
    .plugin(tauri_plugin_fs::init())
    .setup(|app| {
      #[cfg(target_os = "linux")]
      install_pinch_zoom(app);
      Ok(())
    })
    .run(tauri::generate_context!())
    .expect("error while building tauri application");
}
