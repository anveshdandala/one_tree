1. **Choose one processing flow.** Recommended: a background worker claims `PENDING` files and processes them asynchronously, instead of making the save API wait for PDF processing.
2. **Make the request path and payload agree.** Node currently sends `{ windowData, cloudURLs }`, while FastAPI expects `{ fileId, cloudUrl }`. Also align the URL with FastAPI’s `/nodes/process` mount.
3. **Configure service connectivity.** Set `FILE_PROCESSOR_URL` for the backend. If the worker connects directly to Postgres, give the processor service a valid `DATABASE_URL` and ensure it can reach the database.
4. **Ensure the worker actually runs.** It exists in `services/workers/file_processer.py`, but isn’t started by the FastAPI app or current service container configuration.
5. **Make file processing reliable.** Atomically claim each pending file to prevent duplicate work; persist chunks; update status to `PROCESSED` or `FAILED`; define how retries work.
6. **Fix the save route’s completion path.** `branches.js` imports `saveNodeData`, which wasn’t found in the controller, and `processNodeData` doesn’t send a response or call `next()`.
7. **Reduce processing overhead.** Avoid blocking HTTP calls in async handlers, full-document text copies, and returning all chunks through Node. Extract and chunk incrementally, then bulk-write chunks.
8. **Add focused integration tests.** Cover request/route compatibility, successful cloud download and chunk persistence, download or extraction failures, and duplicate worker claims.
