
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import './AdminDashboard.css'
import API_BASE_URL from './api'

function AdminDashboard() {
  const navigate = useNavigate()

  const [contacts, setContacts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [confirmingId, setConfirmingId] = useState(null)
  const [actionMessage, setActionMessage] = useState("")
  const [deletingId, setDeletingId] = useState(null)

  const token = sessionStorage.getItem('adminToken')

  useEffect(() => {
    if (!token) {
      navigate('/admin')
      return
    }

    fetchContacts()
  }, [])

  async function fetchContacts() {
    try {
      const response = await fetch(`${API_BASE_URL}/api/contacts`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      })

      if (!response.ok) {
        throw new Error("Unable to load contacts")
      }

      const data = await response.json()
      setContacts(data)
      setError("")

    } catch (err) {
      console.error(err)
      setError("Could not load contact enquiries.")
    } finally {
      setLoading(false)
    }
  }

  async function confirmContact(contactId) {
    setConfirmingId(contactId)
    setActionMessage("")

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/contacts/${contactId}/confirm`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || "Email could not be sent")
      }

      setActionMessage("Confirmation email sent successfully!")
      await fetchContacts()

    } catch (error) {
      setActionMessage(error.message)
    } finally {
      setConfirmingId(null)
    }
  }

  async function deleteContact(contactId) {
    const shouldDelete = window.confirm(
      "Are you sure you want to delete this enquiry?"
    )

    if (!shouldDelete) return

    setDeletingId(contactId)
    setActionMessage("")

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/contacts/${contactId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || "Could not delete enquiry")
      }

      setActionMessage("Contact enquiry deleted successfully!")
      await fetchContacts()

    } catch (error) {
      setActionMessage(error.message)

    } finally {
      setDeletingId(null)
    }
  }

  function handleLogout() {
    sessionStorage.removeItem('adminToken')
    navigate('/admin')
  }

  const totalContacts = contacts.length

  const pendingContacts = contacts.filter(
    contact => contact.status === "Pending"
  ).length

  const confirmedContacts = contacts.filter(
    contact => contact.status === "Confirmed"
  ).length

  return (
    <div className="dashboard">

      {/* Sidebar */}
      <aside className="sidebar">
        <h2>AdCraft<span>AI</span></h2>

        <nav>
          <a href="#overview">Dashboard</a>
          <a href="#contacts">Contact Enquiries</a>
          <a href="#ads">My Advertisements</a>
          <Link to="/admin/create-ad">Create Advertisement</Link>
        </nav>

        <button className="logout-button" onClick={handleLogout}>
          Logout
        </button>
      </aside>

      {/* Main Content */}
      <main className="dashboard-main">

        <header className="dashboard-header">
          <div>
            <h1>Admin Dashboard</h1>
            <p>Manage your advertising platform.</p>
          </div>

          <div className="admin-profile">
            Admin
          </div>
        </header>

        {/* Contact Statistics */}
        <section className="dashboard-stats" id="overview">

          <div className="stat-card">
            <h3>Total Contacts</h3>
            <h2>{totalContacts}</h2>
          </div>

          <div className="stat-card">
            <h3>Pending Contacts</h3>
            <h2>{pendingContacts}</h2>
          </div>

          <div className="stat-card">
            <h3>Confirmed Contacts</h3>
            <h2>{confirmedContacts}</h2>
          </div>

        </section>

        {/* Advertisement Statistics */}
        <section className="dashboard-stats">

          <div className="stat-card">
            <h3>Total Ads</h3>
            <h2>12</h2>
          </div>

          <div className="stat-card">
            <h3>Published Ads</h3>
            <h2>8</h2>
          </div>

          <div className="stat-card">
            <h3>Draft Ads</h3>
            <h2>4</h2>
          </div>

        </section>

        {/* Contact Enquiries */}
        <section className="ads-section" id="contacts">

          <div className="section-heading">
            <div>
              <h2>Contact Enquiries</h2>
              <p>Manage enquiries submitted by clients.</p>
              {actionMessage && <p>{actionMessage}</p>}
            </div>

            <button
              className="create-ad-button"
              onClick={fetchContacts}
            >
              Refresh Contacts
            </button>
          </div>

          {loading && <p>Loading contacts...</p>}
          {error && <p>{error}</p>}

          {!loading && !error && contacts.length === 0 && (
            <p>No contact enquiries found.</p>
          )}

          {!loading && contacts.length > 0 && (
            <div className="ads-table contact-table">

              <div className="ad-row ad-table-heading">
                <span>ID</span>
                <span>Name</span>
                <span>Email</span>
                <span>Phone</span>
                <span>Business</span>
                <span>Status</span>
                <span>Action</span>
              </div>

              {contacts.map(contact => (
                <div className="ad-row" key={contact.id}>

                  <span>{contact.id}</span>
                  <span>{contact.name}</span>
                  <span>{contact.email}</span>
                  <span>{contact.phone}</span>
                  <span>{contact.business_name || "Not provided"}</span>

                  <span className={
                    contact.status === "Confirmed" ? "published" : "draft"
                  }>
                    {contact.status}
                  </span>

                  <span>
                    {contact.status === "Pending" ? (
                      <button
                        className="confirm-button"
                        disabled={confirmingId === contact.id || deletingId === contact.id}
                        onClick={() => confirmContact(contact.id)}
                      >
                        {confirmingId === contact.id ? "Sending..." : "Confirm"}
                      </button>
                    ) : (
                      <span>Confirmed</span>
                    )}
                  </span>

                  <div className="contact-requirements">
                    <strong>Requirements:</strong>
                    <p>{contact.requirements}</p>
                  </div>

                  <div className="contact-delete-row">
                    <button
                      className="delete-button"
                      disabled={deletingId === contact.id || confirmingId === contact.id}
                      onClick={() => deleteContact(contact.id)}
                    >
                      {deletingId === contact.id ? "Deleting..." : "Delete"}
                    </button>
                  </div>

                </div>
              ))}

            </div>
          )}

        </section>

        {/* Advertisements */}
        <section className="ads-section" id="ads">

          <div className="section-heading">
            <div>
              <h2>My Advertisements</h2>
              <p>Manage your created advertisements.</p>
            </div>

            <Link to="/admin/create-ad" className="create-ad-button">
              + Create New Ad
            </Link>
          </div>

        </section>

      </main>
    </div>
  )
}

export default AdminDashboard
