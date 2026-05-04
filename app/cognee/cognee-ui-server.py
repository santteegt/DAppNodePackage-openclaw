import cognee
import signal


def pid_callback(pid):
  print(f'Cognee UI started with PID: {pid}')

server = None

if __name__ == '__main__':

  # Start just the frontend
  server = cognee.start_ui(
    pid_callback,
    auto_download=True,
    open_browser=False
  )
  try:
    server.wait()
  except KeyboardInterrupt:
    print("Ctrl+C received; stopping subprocess...")
    server.send_signal(signal.SIGTERM)
    server.wait()
