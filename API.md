# Local research API

The [public terminal](https://quantlab-lovat.vercel.app) works independently of this optional service. Run the commands below in the repository root. The example uses PowerShell 7, Node 22 and Python 3.13.

## SQLite development setup

```powershell
npm ci
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r backend/requirements.txt
$key = .venv\Scripts\python.exe -c "import secrets; print(secrets.token_hex(32))"
$env:QUANTLAB_KEYS = @{researcher=$key} | ConvertTo-Json -Compress
$api = Start-Process -FilePath .venv\Scripts\python.exe -ArgumentList '-m','uvicorn','backend.api:app','--host','127.0.0.1','--port','8000' -WindowStyle Hidden -PassThru
```

Keep the first shell open. In a second shell in the same directory, start the worker.

```powershell
.venv\Scripts\python.exe -m backend.worker
```

The first shell still holds the key. Submit an experiment and fetch its status there. Repeat the final command until the job finishes.

```powershell
$headers = @{ Authorization = "Bearer $key" }
$uri = 'http://127.0.0.1:8000/experiments'
$job = Invoke-RestMethod -Uri $uri -Method Post -Headers $headers -ContentType 'application/json' -Body '{}'
Invoke-RestMethod -Uri "$uri/$($job.id)" -Headers $headers
```

Stop the API with `Stop-Process -Id $api.Id` and interrupt the worker with Ctrl+C. The [interactive API docs](http://127.0.0.1:8000/docs) include an **Authorize** dialog. OpenAPI JSON is available at `/openapi.json`. The default database is `quantlab.sqlite` in the working directory.

### PostgreSQL alternative

With Docker Desktop running and the same QUANTLAB_KEYS variable set, use this instead of both local processes.

```powershell
$env:DB_PASSWORD = python -c "import secrets; print(secrets.token_hex(32))"
docker compose up --build
```

Keep the generated password for later use with the same database volume. The API listens on loopback. Postgres and the worker have no published ports. Stop with `docker compose down`. The database volume remains.

## Contract

Use `Authorization: Bearer <token>` on each operation. The server reads a JSON mapping of unique tenant names to keys at least 24 characters long.

| Method and path | Behavior |
| --- | --- |
| POST /experiments | Validate the envelope and enqueue. HTTP 202 returns id and state |
| GET /experiments?limit=20&offset=0 | Newest first. Limit 1–100. Returns id, state and Unix creation time |
| GET /experiments/{id} | Returns state, result and error. Other owners see 404 |
| DELETE /experiments/{id} | Cancel a pending or running job. HTTP 409 if no matching cancellable job exists |

Example body for the demo pair

```json
{"task":"backtest","c":{"symbol":"GLD","pair":"QQQ","strategy":"Pairs Rotation"}}
```

Poll the returned ID until COMPLETED, FAILED or CANCELLED. A request may pass envelope validation and later fail a strategy or data check. Cancelled work may run to timeout, but cannot commit a result.

| Task | Inputs and output |
| --- | --- |
| backtest | Optional partial `c` using the [config fields](core/config.ts). Returns the entire run, input bars, metrics and assumptions |
| search | Same inputs. Evaluates a fixed MA grid on expanding windows |
| optimize | Three datasets or the first three demos. Optional `cap` in [1/3,1] and `objective`. Returns full-sample grid and frontier |
| calendar | First supplied dataset. Checks daily dates against XNYS within the installed calendar range |
| models | First supplied dataset with at least 122 valid bars and both directions in training. Returns three held-out folds |

Submit up to three `datasets`. Each is an object with `symbol`, optional `source`, `adjustment` and `bars`. See the [dictionary](DATA_DICTIONARY.md). Omitting datasets for the first three tasks selects synthetic samples. Custom datasets replace the demo list in the service. Only the browser supports interactive paper orders.
