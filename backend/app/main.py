from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .routers import auth, dashboard, ai

app = FastAPI(title="Thedal AI Backend", version="1.0.0")

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Routers
app.include_router(auth.router)
app.include_router(dashboard.router)
app.include_router(ai.router)
