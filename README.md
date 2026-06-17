# BigQuery Release Notes Tracker & Broadcaster

A modern, responsive, and aesthetically rich single-page web dashboard that fetches Google Cloud's BigQuery release notes XML feed, structures the daily aggregates into individually selectable updates, and lets you compose and broadcast formatted Tweets directly to X (Twitter).

---

## 🚀 Key Features

*   **Server-Side XML Proxy**: Fetches Google Cloud's Atom feed on the backend to bypass browser Cross-Origin Resource Sharing (CORS) security policies.
*   **Granular Topic Splitting**: Utilizes a backend parser to split aggregated daily releases into individual topic cards categorized by type (**Feature**, **Announcement**, **Issue**, or **Deprecated**).
*   **Real-time Filters & Search**: Search keywords or filter by category tag instantly in-memory.
*   **Smart Tweet Broadcast Composer**: Auto-generates tweet drafts from selected release notes, dynamically truncates description snippets to fit within X's **280-character limit**, and opens Twitter Web Intents for seamless broadcasting.
*   **Copy to Clipboard**: Quick-copy parsed plain text formatted descriptions with instant UI success animations.
*   **Tech Aesthetics**: Implements an dark-theme user interface with glowing ambient effects, animated skeletons, and responsive components.

---

## 🛠️ Tech Stack

*   **Backend**: Node.js & Express
*   **Frontend**: Vanilla HTML5, CSS3, and JavaScript (ES6)
*   **XML Parsing**: `fast-xml-parser`

---

## 📁 Project Structure

```
├── public/
│   ├── css/
│   │   └── styles.css       # Core typography, responsive layout, & glow styles
│   ├── js/
│   │   └── client.js        # Filters, search matching, & twitter composer logic
│   └── index.html           # Main semantic HTML structure
├── .gitignore               # Standard project ignores (node_modules, logs, envs)
├── server.js                # Express app proxying & parsing feed API
├── package.json             # NPM project scripts and dependency configuration
└── README.md                # This file
```

---

## 💻 Getting Started

### Prerequisites
Make sure you have Node.js and NPM installed on your machine.

### Installation
1. Clone the repository (or copy the project files):
   ```bash
   git clone https://github.com/Vishrudha18/Kaggle-Task-2-Event-talks-app.git
   cd Kaggle-Task-2-Event-talks-app
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

### Running the App
1. Start the server:
   ```bash
   npm start
   ```

2. Open your browser and navigate to:
   👉 **[http://localhost:3000](http://localhost:3000)**

---

## 📄 License
This project is open-source and available under the [ISC License](LICENSE).
