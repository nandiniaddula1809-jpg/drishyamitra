# 📸 DrishyaMitra AI Agent
**Intelligent Photo Management Assistant**

---

## 🛑 The Problem
- **Digital Hoarding:** We take thousands of photos but struggle to organize them.
- **Search Frustration:** Finding a specific photo from years ago (e.g., "that beach trip with Rahul") takes forever scrolling through a massive gallery.
- **Duplicate Clutter:** Storage is wasted by visually identical or highly similar burst photos.
- **Lost Context:** Photos lose their story without captions or tags.

---

## 💡 The Solution: DrishyaMitra AI
An AI-powered local photo management agent that intelligently organizes, tags, and understands your photo library, allowing you to manage and search your memories using natural language.

---

## ✨ Key Features

1. **🔍 Natural Language Search**
   - Search how you speak: *"Show me photos of Rahul at the beach from last year."*
   - Powered by NLP intent detection and filtering.

2. **🏷️ Smart Classification (Groq Vision AI)**
   - Automatically detects objects, scenes, and activities (e.g., food, pets, nature, wedding).
   - Driven by the blazing-fast *Llama 3.2 Vision* model.

3. **👤 Facial Recognition & Grouping**
   - Detects faces using OpenCV Haar Cascades.
   - Groups the same people across different photos using Histogram-based matching.
   - Allows renaming identified people ("Person 1" -> "Rahul").

4. **🤖 Conversational AI Assistant**
   - Built-in chatbot powered by *Llama 3.3 70B*.
   - Ask your gallery questions: *"How many photos do I have?"* or *"Can you find pictures of my dog?"*

5. **📁 Auto-Generated Smart Albums**
   - Zero-effort organization. AI groups photos dynamically into "Trips", "People", and "Categories".

6. **🔄 Intelligent Duplicate Detection**
   - Uses Perceptual Hashing (Average + Difference combinations).
   - Groups similar images so you can easily clean up your library.

7. **📝 Auto-Captioning**
   - Generates human-like descriptions of the photo based on detected tags and scene context.

---

## 🛠️ Architecture & Tech Stack

**Frontend (The UI)**
- Pure HTML5, CSS3, Vanilla JavaScript (No heavy frameworks!).
- Premium Dark Mode UI with Glassmorphism, smooth animations, and responsive flex grids.

**Backend (The Brain)**
- **FastAPI / Python:** Lightning-fast, asynchronous API handling.
- **SQLite / SQLAlchemy:** Lightweight, zero-config local database for metadata.

**AI Layer (The Intelligence)**
- **Groq API:** Llama-3.2 Vision (Classification, Captioning) & Llama-3.3 70B (Chat LLM).
- **OpenCV:** Face detection.
- **ImageHash & Pillow:** Duplicate detection and image processing pipeline.

---

## ⚙️ How It Works (The Pipeline)

When you drag-and-drop a photo, our asynchronous background thread does the heavy lifting:
1. **Thumbnail Generation** (Resizes for fast UI rendering).
2. **Face Detection** (Extracts bounding boxes and creates face encodings).
3. **Groq Vision Tagging** (Analyzes the scene and returns structured JSON tags).
4. **Caption Generation** (VLM synthesizes the tags and faces into a descriptive sentence).
5. **Perceptual Hashing** (Creates a visual footprint to find future duplicates).
6. **Database Save** (Stores all generated metadata attached to the original photo).

---

## 🚀 Why DrishyaMitra? (Hackathon USP)
- **Local-First Speed:** Background processing ensures the UI never hangs.
- **Advanced AI Integration:** Going beyond simple EXIF data by actually *understanding* the pixels using Groq's insanely fast LLMs/VLMs.
- **Conversational Interface:** Bridging the gap between a standard gallery app and a personalized digital assistant.
- **Beautiful UI:** A visually stunning frontend that rivals premium consumer apps.

---

## 🔮 Future Scope
- **Offline/On-Device Models:** Swapping Groq for localized quantized models (like smaller GGUF models) for 100% privacy without internet.
- **Location Mapping:** Extracting GPS EXIF data and plotting memories on an interactive map.
- **Event Grouping:** Automatically clustering photos taken within the same short time span into chronological "Stories."
- **Cloud Backup Integration:** Syncing the intelligently organized library to Google Drive or AWS S3.

---

# Thank You! 
**Any Questions?**
