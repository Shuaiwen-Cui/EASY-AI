@echo off
setlocal EnableExtensions DisableDelayedExpansion

cd /d "%~dp0" || exit /b 1

where git >nul 2>&1
if errorlevel 1 (
    echo Error: Git is not installed or is not available in PATH.
    exit /b 1
)

if not exist ".git" (
    echo Error: this script must be in the repository root.
    exit /b 1
)

git symbolic-ref --quiet HEAD >nul 2>&1
if errorlevel 1 (
    echo Error: cannot push without a checked-out branch.
    exit /b 1
)

set "REMOTE_URL=https://github.com/Shuaiwen-Cui/EASY-AI.git"
git remote get-url origin >nul 2>&1
if errorlevel 1 (
    git remote add origin "%REMOTE_URL%"
    if errorlevel 1 exit /b 1
) else (
    git remote set-url origin "%REMOTE_URL%"
    if errorlevel 1 exit /b 1
    git remote set-url --push origin "%REMOTE_URL%"
    if errorlevel 1 exit /b 1
)

git add -A
if errorlevel 1 exit /b 1

rem Preserve executable permissions when the first upload is from Windows.
for %%F in (linux-upload.sh mac-upload.sh preview.sh Ops.sh) do if exist "%%F" (
    git update-index --chmod=+x -- "%%F"
    if errorlevel 1 exit /b 1
)

git diff --cached --quiet
if errorlevel 2 exit /b 1
if not errorlevel 1 goto no_changes

set "COMMIT_MESSAGE=%~1"
:next_arg
shift
if "%~1"=="" goto commit
set "COMMIT_MESSAGE=%COMMIT_MESSAGE% %~1"
goto next_arg

:commit
if not defined COMMIT_MESSAGE set "COMMIT_MESSAGE=Upload repository"
git commit -m "%COMMIT_MESSAGE%"
if errorlevel 1 exit /b 1
goto push

:no_changes
echo No new changes to commit.

:push
git push --set-upstream origin HEAD
if errorlevel 1 (
    echo Error: push failed. Check the Git output above.
    exit /b 1
)

echo Upload completed successfully.
exit /b 0
