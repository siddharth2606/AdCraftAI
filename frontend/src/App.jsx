
import CreateAd from './CreateAd'
import AdminDashboard from './AdminDashboard'
import { Routes, Route, Link, Navigate, Outlet } from 'react-router-dom'
import AdminLogin from './AdminLogin'
import { useEffect, useState, useRef } from 'react'
import './App.css'
import API_BASE_URL from './api'

function ProtectedRoute() {
  const token = sessionStorage.getItem('adminToken')

  return token ? <Outlet /> : <Navigate to="/admin" replace />
}

function App() {
  const [backendStatus, setBackendStatus] = useState("Connecting...")
  const [contactStatus, setContactStatus] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  const videoRefs = useRef([])

  const [volume, setVolume] = useState(1)
  const [isMuted, setIsMuted] = useState(false)

  function handleVolumeChange(value) {
    const newVolume = Number(value)

    setVolume(newVolume)
    setIsMuted(newVolume === 0)

    videoRefs.current.forEach(video => {
      if (video) {
        video.volume = newVolume
        video.muted = newVolume === 0
      }
    })
  }

  function toggleMute() {
    const newMuted = !isMuted

    setIsMuted(newMuted)

    videoRefs.current.forEach(video => {
      if (video) {
        video.muted = newMuted
      }
    })
  }

  useEffect(() => {
    fetch(fetch(`${API_BASE_URL}/api/health`))
      .then(response => response.json())
      .then(data => setBackendStatus(data.status))
      .catch(error => {
        console.error("Backend connection failed:", error)
        setBackendStatus("Disconnected")
      })
  }, [])

  async function handleContactSubmit(e) {
    e.preventDefault()
    setIsSubmitting(true)
    setContactStatus("")

    const form = e.target
    const formData = new FormData(form)

    const contactData = {
      name: formData.get("name"),
      email: formData.get("email"),
      phone: formData.get("phone"),
      business_name: formData.get("business_name"),
      requirements: formData.get("requirements")
    }

    try {
      const response = await fetch(`${API_BASE_URL}/api/contact`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(contactData)
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || "Something went wrong")
      }

      setContactStatus("Thank you! Your enquiry has been submitted successfully.")
      form.reset()

    } catch (error) {
      console.error("Contact submission failed:", error)
      setContactStatus("Unable to submit your enquiry. Please try again.")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Routes>

      <Route path="/" element={
        <div>

          {/* Navigation */}
          <nav className="navbar">
            <h2>AdCraft<span>AI</span></h2>

            <div className="nav-links">
              <a href="#home">Home</a>
              <a href="#services">Services</a>
              <a href="#portfolio">Portfolio</a>
              <a href="#contact">Contact</a>
            </div>

            <div className="nav-actions">
              <Link to="/admin" className="nav-button">
                Admin
              </Link>

              <a href="#contact" className="nav-button">
                Get Started
              </a>
            </div>
          </nav>

          {/* Hero Section */}
          <section className="hero" id="home">
            <div className="hero-content">
              <p className="tagline">AI POWERED ADVERTISING</p>

              <h1>
                Turn Your Ideas Into
                <span> Powerful Advertisements.</span>
              </h1>

              <p className="hero-description">
                We create creative, engaging and professional advertisements
                that help businesses grow and reach more customers.
              </p>

              <p className="backend-status">
                Backend Status: {backendStatus}
              </p>

              <div className="hero-buttons">
                <a href="#portfolio" className="primary-button">
                  Explore Our Work
                </a>

                <a href="#contact" className="secondary-button">
                  Contact Us
                </a>
              </div>
            </div>
          </section>

          {/* Services Section */}
          <section className="services" id="services">
            <p className="tagline">WHAT WE DO</p>
            <h2>Our Advertising Services</h2>

            <div className="service-container">
              <div className="service-card">
                <h3>Text Ads</h3>
                <p>Creative advertising copy for your products and business.</p>
              </div>

              <div className="service-card">
                <h3>Image Ads</h3>
                <p>Attractive visual advertisements for your brand.</p>
              </div>

              <div className="service-card">
                <h3>Social Media Ads</h3>
                <p>Engaging content for different social media platforms.</p>
              </div>
            </div>
          </section>

          {/* Portfolio Section */}
          <section className="portfolio" id="portfolio">
            <p className="tagline">OUR CREATIVE WORK</p>
            <h2>Featured Advertisements</h2>

            <div className="portfolio-container">

              <div className="portfolio-card">
                <div className="ad-preview ad-one">
                  <span>SMART WATCH</span>
                  <h3>Upgrade Your Lifestyle.</h3>
                  <p>Technology Meets Style.</p>
                </div>
                <h3>Smart Watch Advertisement</h3>
                <p>Product promotion campaign</p>
              </div>

              <div className="portfolio-card">
                <div className="ad-preview ad-two">
                  <span>SKINCARE BRAND</span>
                  <h3>Glow Naturally.</h3>
                  <p>Care That Shines.</p>
                </div>
                <h3>Skincare Advertisement</h3>
                <p>Beauty product campaign</p>
              </div>

              <div className="portfolio-card">
                <div className="ad-preview ad-three">
                  <span>FOOD BRAND</span>
                  <h3>Taste The Happiness.</h3>
                  <p>Freshness In Every Bite.</p>
                </div>
                <h3>Food Advertisement</h3>
                <p>Food promotion campaign</p>
              </div>

            </div>
          </section>

          {/* AI Advertisement Demo Videos */}
          <section className="demo-videos" id="demo-videos">
            <p className="tagline">WATCH OUR WORK</p>
            <h2>AI Advertisement Showreel</h2>
            <p className="demo-description">
              Explore our creative AI-powered advertisement videos.
            </p>

            <div className="demo-video-container">

              <div className="demo-video-card">
                <video
                  ref={(el) => (videoRefs.current[0] = el)}
                  controls
                  playsInline
                  preload="auto"
                >
                  <source src="/videos/Untitled%20video%20(5).mp4" type="video/mp4" />
                  Your browser does not support video playback.
                </video>
                <h3>Ad Demo 01</h3>
              </div>

              <div className="demo-video-card">
                <video
                  ref={(el) => (videoRefs.current[1] = el)}
                  controls
                  playsInline
                  preload="auto"
                >
                  <source src="/videos/Untitled%20video%20(6).mp4" type="video/mp4" />
                  Your browser does not support video playback.
                </video>
                <h3>Ad Demo 02</h3>
              </div>

              <div className="demo-video-card">
                <video
                  ref={(el) => (videoRefs.current[2] = el)}
                  controls
                  playsInline
                  preload="auto"
                >
                  <source src="/videos/Untitled%20video%20(7).mp4" type="video/mp4" />
                  Your browser does not support video playback.
                </video>
                <h3>Ad Demo 03</h3>
              </div>

            </div>
          </section>

          {/* Pricing Section */}
          <section className="pricing" id="pricing">
            <p className="tagline">SIMPLE PRICING</p>
            <h2>Choose Your Advertising Package</h2>

            <div className="pricing-container">

              <div className="pricing-card">
                <h3>Basic</h3>
                <p>For individuals and small businesses.</p>
                <h2>Custom Pricing</h2>
                <ul>
                  <li>Creative Ad Copy</li>
                  <li>Product Description</li>
                  <li>One Advertising Platform</li>
                </ul>
                <a href="#contact">Contact for Pricing</a>
              </div>

              <div className="pricing-card featured">
                <h3>Standard</h3>
                <p>For growing businesses.</p>
                <h2>Custom Pricing</h2>
                <ul>
                  <li>Multiple Ad Copies</li>
                  <li>Audience Targeting Ideas</li>
                  <li>Social Media Ad Content</li>
                </ul>
                <a href="#contact">Contact for Pricing</a>
              </div>

              <div className="pricing-card">
                <h3>Premium</h3>
                <p>For brands looking for more.</p>
                <h2>Custom Pricing</h2>
                <ul>
                  <li>Complete Ad Campaign Ideas</li>
                  <li>Multiple Platform Content</li>
                  <li>Priority Support</li>
                </ul>
                <a href="#contact">Contact for Pricing</a>
              </div>

            </div>
          </section>

          {/* Contact Section */}
          <section className="contact" id="contact">
            <p className="tagline">GET IN TOUCH</p>
            <h2>Let's Grow Your Business</h2>
            <p>Tell us about your product and advertising requirements.</p>

            <form className="contact-form" onSubmit={handleContactSubmit}>
              <input type="text" name="name" placeholder="Your Name" required />
              <input type="email" name="email" placeholder="Your Email" required />
              <input type="tel" name="phone" placeholder="Your whatsapp Number" required />
              <input type="text" name="business_name" placeholder="Product / Brand Name" />

              <textarea
                name="requirements"
                placeholder="Tell us about your advertising requirements..."
                rows="5"
                required
              />

              <button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Submitting..." : "Send Message"}
              </button>

              {contactStatus && (
                <p role="status">{contactStatus}</p>
              )}
            </form>
          </section>

          <footer className="site-footer">
            <div className="footer-content">

              <div className="footer-brand">
                <h2>AdCraft<span>AI</span></h2>
                <p>© 2026 AdCraftAI. All rights reserved.</p>
              </div>

              <div className="footer-links">
                <h3>Quick Links</h3>
                <a href="#home">Home</a>
                <a href="#services">Services</a>
                <a href="#portfolio">Portfolio</a>
                <a href="#contact">Contact</a>
              </div>

              <div className="footer-links">
                <h3>Explore</h3>
                <a href="#demo-videos">Showreel</a>
                <a href="#pricing">Pricing</a>
                <a href="#contact">Get Started</a>
              </div>

            </div>

            <div className="footer-bottom">
              <p>© 2026 AdCraftAI. All rights reserved.</p>
            </div>
          </footer>

        </div>
      } />

      {/* Public Admin Login */}
      <Route path="/admin" element={<AdminLogin />} />

      {/* Protected Admin Pages */}
      <Route element={<ProtectedRoute />}>
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
        <Route path="/admin/create-ad" element={<CreateAd />} />
      </Route>

    </Routes>
  )
}

export default App
