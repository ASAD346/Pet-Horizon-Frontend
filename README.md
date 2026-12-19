# Pet Horizon Frontend 🐾

## 📥 Clone the Repository

## Open CMD or Terminal and go to the folder where you want the project.

## Example:

## cd E:\Github_Repo

## Then clone the repository:

git clone git@github.com:ASAD346/Pet-Horizon-Frontend.git

## This will create a folder named:

## Pet-Horizon-Frontend

## 📂 Open the Project

## Move into the project folder:

cd Pet-Horizon-Frontend

## 📦 Install Dependencies

## Run:

npm install

## This installs all required packages.

## ▶️ Start the Project

## Run:

npx expo start
🌿 Create Your Own Branch

Before making changes, create a new branch.

Example:

git checkout -b feature/login-screen

Branch naming examples:

feature/navbar
feature/profile-screen
feature/chat-ui
✏️ Make Changes

Edit the files and save your work.

✅ Check Changed Files
git status
➕ Add Changes
git add .
💾 Commit Changes
git commit -m "Added login screen UI"

Write a short message describing your changes.

🚀 Push Changes to GitHub
git push -u origin your-branch-name

Example:

git push -u origin feature/login-screen
🔄 Pull Latest Changes

Before starting work every day, run:

git pull origin main

This updates your project with the latest code.

⚠️ Important Rules
Do NOT push directly to main
Always create a new branch
Pull latest changes before starting work
Write clear commit messages
👥 Creating Pull Requests

After pushing your branch:

Open GitHub repository
Click "Compare & pull request"
Create Pull Request into main
🛠 Common Commands
See current branch
git branch
Switch branch
git checkout branch-name
See remote repository
git remote -v
Pull latest code
git pull origin main
Push code
git push

## 📦 Android & Play Store Builds

- **EAS Cloud AAB (Play Store Production):**
  ```powershell
  npm run build:aab:prod
  ```
- **Local AAB Build:**
  ```powershell
  npm run build:aab:local
  ```

## 🖼️ Image Compression & Offline Sync

- **Fast Native Compression (`lib/uploadUtils.ts`):** Images are compressed and downscaled off the JS thread via `expo-image-manipulator` (JPEG, `0.72` quality, max `1200px`) before upload.
- **Upload Timeout (`services/journal/uploadJournalImage.ts`):** Journal image uploads use a 25-second `AbortController` timeout so weak connections fail fast instead of hanging.
- **Offline Sync Queue (`lib/syncQueue.ts`):** Failed network/timeout uploads are persisted in `AsyncStorage` (with compressed images saved in `Paths.document`) and automatically synced when connectivity returns.
