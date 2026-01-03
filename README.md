How to use it:

Excel File Format - Your spreadsheet should have these columns:

Payer - Who paid for the expense
Amount - Total cost
SharedWith - Either:

A number (e.g., 3 for 3-way split)
Names separated by commas (e.g., Alice, Bob, Charlie)


Description (optional) - What the expense was for


Upload - Click the upload area and select your Excel file
View Results - The app will automatically:

Display all expenses
Calculate optimal settlements (minimizing transactions)
Show who owes whom and how much



Features:

✨ Smooth animations and modern design
📊 Real-time calculation using the optimal settlement algorithm
💰 Clear breakdown of all expenses
✅ Simple settlement instructions

The app uses a greedy algorithm to minimize the number of transactions needed to settle everyone up - just like Splitwise!

Here's how to run the app on your Mac:
Option 1: Quick Setup (Recommended)
Using Vite (fastest way):
bash# 1. Create a new React project
npm create vite@latest splitwise-app -- --template react

# 2. Navigate to the folder
cd splitwise-app

# 3. Install dependencies
npm install xlsx lucide-react

# 4. Replace src/App.jsx with the app I created
# (copy the content from splitwise-app.jsx into src/App.jsx)

# 5. Run the app
npm run dev
Then open your browser to http://localhost:5173

