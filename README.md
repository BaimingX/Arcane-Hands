# 🔮 Arcane Hands (奥术之手)

> **Experience magic, manipulate reality, and divine the future — all with your bare hands.**
> 
> *A React + Three.js experiment powered by MediaPipe hand tracking.*

![Arcane Hands Banner](https://via.placeholder.com/1200x400?text=Arcane+Hands+Demo)

## 📖 Introduction (简介)

**Arcane Hands** is an interactive web experience that turns your webcam into a magical interface. By tracking your hand gestures in real-time, it allows you to cast spells, assemble 3D objects, and perform tarot readings without touching a keyboard or mouse.

Inspired by *Doctor Strange* and *Iron Man*, this project explores the future of Natural User Interfaces (NUI) on the web.

## ✨ Core Features (核心功能)

### 1. Magic Spells (魔法光效)
Channel your inner Sorcerer Supreme.
*   **Gestures**: Open Palm, Point, Thumbs Up, OK Sign.
*   **Effects**: Summon Doctor Strange-style mandalas, control video playback opacity, and cast energy beams from your palm.
*   **Tech**: Custom shader materials, particle systems, and alpha-channel video texturing.

### 2. Gamepad Assembly (手柄组装)
Exploded view interaction.
*   **Interaction**: Control the assembly/disassembly of a game controller using hand depth (push/pull).
*   **Tech**: High-performance image sequence player (300+ frames) synchronized with hand Z-axis depth.

### 3. Tarot Reading (塔罗占卜)
A mystical 3D card reading experience.
*   **Interaction**: Rotate a floating carousel of 22 Major Arcana cards using a "Pinch" gesture. Flip cards with an "Open Palm" gesture.
*   **Physics**: Inertia-based rotation for a realistic heavy-object feel.
*   **Visuals**: AI-generated mystical card backs and dynamic lighting.

---

## 🛠 Tech Stack (技术栈)

*   **Vision & AI**: [MediaPipe Hands](https://developers.google.com/mediapipe/solutions/vision/hand_landmarker) (Real-time tracking)
*   **3D Engine**: [React Three Fiber](https://docs.pmnd.rs/react-three-fiber) (Three.js for React)
*   **Framework**: React + Vite
*   **Styling**: TailwindCSS

---

## 🚀 Getting Started (快速开始)

### Prerequisites
*   Node.js (v16 or higher)
*   A computer with a webcam

### Installation

1.  **Clone the repository**
    ```bash
    git clone https://github.com/YOUR_USERNAME/arcane-hand-gestures.git
    cd arcane-hand-gestures
    ```

2.  **Install dependencies**
    ```bash
    npm install
    ```

3.  **Run the development server**
    ```bash
    npm run dev
    ```

4.  Open [http://localhost:5173](http://localhost:5173) in your browser and allow webcam access.

---

## 📚 Development Process (开发思路)

This project was built using a **"Asset-First + Prompt Engineering"** approach. 

1.  **Find Assets**: High-quality transparent videos, sequence frames, and textures.
2.  **Prompt Decomposition**: Breaking down complex interactions into small, testable coding tasks (e.g., "Log 'Open_Palm' to console" -> "Bind particle to hand center").
3.  **Iterate**: refining physics and visuals based on real-time feedback.

For a detailed breakdown of how each module was built, see [development_process.md](./development_process.md) (if available).

---

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📄 License

MIT License
