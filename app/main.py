import os
from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from app.database import init_db
from app.config import STATIC_DIR, UPLOAD_DIR, THUMBNAIL_DIR
from app.routes import photos, search, albums, chat

# Note: The chat router in DrishyaMitra was likely different from StockSense
# I will keep the imports but insure it maps to what was there.

app = FastAPI(
    title="DrishyaMitra AI Agent",
    description="Intelligent Photo Management Assistant powered by AI",
    version="1.0.0",
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount static directories
app.mount("/uploads/thumbnails", StaticFiles(directory=THUMBNAIL_DIR), name="thumbnails")
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")

# Include routers
app.include_router(photos.router)
app.include_router(search.router)
app.include_router(albums.router)
app.include_router(chat.router)


@app.on_event("startup")
def startup_event():
    """Initialize database on startup."""
    print("🚀 DrishyaMitra AI Agent starting up...")
    init_db()
    print("✅ Database initialized")
    print("📸 Ready to manage your photos!")


@app.get("/")
def serve_frontend():
    """Serve the main HTML page."""
    return FileResponse(os.path.join(STATIC_DIR, "index.html"))


@app.get("/api/health")
def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "service": "DrishyaMitra AI Agent"}
