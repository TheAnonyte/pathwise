# Deployment Guide - Pathwise AI

This guide covers deploying the **frontend to Vercel** and the **backend to Render** (or Railway as an alternative).

---

## 🚀 Frontend Deployment (Vercel)

### Prerequisites
- GitHub account
- Vercel account ([sign up free](https://vercel.com/signup))
- Push your code to a GitHub repository

### Step 1: Prepare Frontend for Deployment

1. **Update API endpoint** in `frontend/src/components/LandingPage.jsx`:

Replace the axios calls to use your deployed backend URL instead of `/api`:

```javascript
// Change from:
const response = await axios.post('/api/analyze-resume', formData, ...)

// To:
const response = await axios.post('https://your-backend-url.onrender.com/api/analyze-resume', formData, ...)
```

> **Note**: You'll get the backend URL after deploying the backend in Step 2.

2. **Create `vercel.json`** in the `frontend/` directory:

```json
{
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "devCommand": "npm run dev",
  "installCommand": "npm install"
}
```

### Step 2: Deploy to Vercel

#### Option A: Using Vercel Dashboard (Recommended)

1. Go to [vercel.com/new](https://vercel.com/new)
2. Click **"Import Project"**
3. Select your GitHub repository
4. Configure project:
   - **Framework Preset**: Vite
   - **Root Directory**: `frontend`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
5. Click **"Deploy"**

#### Option B: Using Vercel CLI

```bash
# Install Vercel CLI
npm install -g vercel

# Navigate to frontend directory
cd pathwise-ai/frontend

# Login to Vercel
vercel login

# Deploy
vercel --prod
```

### Step 3: Configure Environment Variables (if needed)

If you need any frontend environment variables:
1. Go to your Vercel project dashboard
2. Navigate to **Settings** → **Environment Variables**
3. Add variables like `VITE_API_URL`

---

## 🔧 Backend Deployment (Render)

### Prerequisites
- Render account ([sign up free](https://render.com/))
- Your code pushed to GitHub

### Step 1: Prepare Backend for Deployment

1. **Create `render.yaml`** in the `backend/` directory:

```yaml
services:
  - type: web
    name: pathwise-ai-backend
    env: python
    buildCommand: "pip install -r requirements.txt"
    startCommand: "uvicorn main:app --host 0.0.0.0 --port $PORT"
    envVars:
      - key: GEMINI_API_KEY
        sync: false
      - key: PYTHON_VERSION
        value: 3.11.0
```

2. **Update CORS in `backend/main.py`**:

```python
# Replace:
allow_origins=["*"]

# With your Vercel URL:
allow_origins=[
    "https://your-app.vercel.app",
    "http://localhost:3000"  # For local development
]
```

### Step 2: Deploy to Render

1. Go to [dashboard.render.com](https://dashboard.render.com/)
2. Click **"New +"** → **"Web Service"**
3. Connect your GitHub repository
4. Configure:
   - **Name**: pathwise-ai-backend
   - **Root Directory**: `backend`
   - **Environment**: Python 3
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `uvicorn main:app --host 0.0.0.0 --port $PORT`
5. Add Environment Variable:
   - **Key**: `GEMINI_API_KEY`
   - **Value**: Your actual Gemini API key
6. Click **"Create Web Service"**

### Step 3: Get Backend URL

After deployment completes, Render will provide a URL like:
```
https://pathwise-ai-backend.onrender.com
```

Copy this URL and update your frontend code (see Frontend Step 1).

---

## 🔄 Alternative: Backend on Railway

### Deploy to Railway

1. Go to [railway.app](https://railway.app/)
2. Click **"New Project"** → **"Deploy from GitHub repo"**
3. Select your repository
4. Configure:
   - **Root Directory**: `/backend`
   - Add environment variable: `GEMINI_API_KEY`
5. Railway will auto-detect Python and deploy

---

## ✅ Post-Deployment Checklist

### Frontend (Vercel)
- [ ] Update API URLs to point to deployed backend
- [ ] Test file upload functionality
- [ ] Verify routing works (Landing → Dashboard)
- [ ] Check mobile responsiveness

### Backend (Render/Railway)
- [ ] Verify health check: `https://your-backend.onrender.com/`
- [ ] Test `/api/analyze-resume` endpoint
- [ ] Confirm GEMINI_API_KEY is set correctly
- [ ] Update CORS to include Vercel URL

### Integration Testing
- [ ] Upload a test resume on production
- [ ] Verify analysis completes in <10 seconds
- [ ] Test chatbot functionality
- [ ] Test interview mode

---

## 🐛 Troubleshooting

### Frontend Issues

**Build fails on Vercel:**
- Ensure `package.json` is in the `frontend/` directory
- Check that all dependencies are listed in `package.json`
- Verify Node.js version compatibility

**API calls fail:**
- Check that backend URL is correct in axios calls
- Verify CORS is configured on backend
- Check browser console for errors

### Backend Issues

**Deployment fails:**
- Verify `requirements.txt` has all dependencies
- Check Python version (use 3.8+)
- Review Render/Railway logs for errors

**API returns 500 errors:**
- Verify `GEMINI_API_KEY` is set in environment variables
- Check backend logs for detailed error messages
- Test endpoints locally first

**CORS errors:**
- Update `allow_origins` in `main.py` to include Vercel URL
- Ensure `allow_credentials=True` is set

---

## 📊 Monitoring

### Vercel
- View deployment logs in Vercel dashboard
- Monitor function execution times
- Check analytics for traffic

### Render
- View logs in Render dashboard
- Monitor CPU/memory usage
- Set up health check alerts

---

## 🔐 Security Best Practices

1. **Never commit `.env` files** - Use environment variables
2. **Restrict CORS** - Only allow your Vercel domain
3. **Rate limiting** - Consider adding rate limits to API endpoints
4. **API key rotation** - Regularly rotate your Gemini API key

---

## 💰 Cost Estimates

### Free Tier Limits
- **Vercel**: Unlimited deployments, 100GB bandwidth/month
- **Render**: 750 hours/month (enough for 1 service running 24/7)
- **Railway**: $5 free credit/month

### Scaling Costs
- Vercel Pro: $20/month
- Render Starter: $7/month per service
- Railway: Pay-as-you-go after free credit

---

## 🎉 You're Done!

Your Pathwise AI app should now be live at:
- **Frontend**: `https://your-app.vercel.app`
- **Backend**: `https://your-backend.onrender.com`

Share your deployed app and impress at hackathons! 🚀
