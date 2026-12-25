Important Rules to Remember
Every time you open a new PowerShell terminal to work on your backend, run:

PowerShell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope Process
.\venv\Scripts\Activate.ps1
(Always check that (venv) shows up before running your app).


.\backend\venv\Scripts\Activate.ps1


To exit the virtual environment when you're done:

PowerShell
deactivate


python -m app.main


# Inside jarvis/backend
uvicorn app.main:app --reload