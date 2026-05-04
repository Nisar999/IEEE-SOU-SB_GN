# IEEE SOU SB Global Connect

An interactive 3D globe-based platform for visualizing the global network of IEEE Silver Oak University Student Branch alumni. Experience a cinematic journey through the achievements and locations of our alumni worldwide.

## 🚀 Key Features

- **Cinematic Experience**: A high-performance, dramatic entry sequence inspired by premium data visualizations.
- **Interactive 3D Globe**: Explore alumni locations with fluid camera transitions and real-time markers.
- **Live Search**: Find alumni instantly with real-time suggestions and automatic map navigation.
- **Detailed Profiles**: Access comprehensive alumni data, including professional roles, companies, and LinkedIn profiles.
- **Admin Hub**: A dedicated management interface for updating the alumni network in real-time.

## 🛠️ Technology Stack

- **Frontend**: React.js with Vite
- **3D Visualization**: MapLibre GL with a custom cinematic camera engine
- **Styling**: Vanilla CSS with a focus on Glassmorphism and modern aesthetics
- **Animations**: Framer Motion for smooth transitions and interactive UI elements
- **Database**: Firebase Firestore for real-time data persistence

## 🏁 Getting Started

### Prerequisites

- Node.js (Latest LTS recommended)
- A Firebase project for data management

### Installation

1. Clone the repository:
   ```bash
   git clone <repository-url>
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up environment variables:
   Create a `.env` file in the root directory and add your Firebase configuration:
   ```env
   VITE_FIREBASE_API_KEY=your_api_key
   VITE_FIREBASE_AUTH_DOMAIN=your_auth_domain
   VITE_FIREBASE_PROJECT_ID=your_project_id
   VITE_FIREBASE_STORAGE_BUCKET=your_storage_bucket
   VITE_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
   VITE_FIREBASE_APP_ID=your_app_id
   ```

4. Run the development server:
   ```bash
   npm run dev
   ```

## 📂 Project Structure

- `src/components`: Reusable UI components (Map, Search, Filters, etc.)
- `src/pages`: Main application views (Home, Admin)
- `src/assets`: Logos and visual assets
- `src/services`: Firebase and data fetching logic
- `src/hooks`: Custom React hooks for map and data state

---

Developed with ❤️ for **IEEE Silver Oak University Student Branch**.
