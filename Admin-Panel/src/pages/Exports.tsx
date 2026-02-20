import { useState } from 'react'
import { FileDown, FileUp, X, Loader2, History, Calendar } from 'lucide-react'
import { downloadWeeklyApprovedLoansCsv, getExportHistory, type ExportHistory } from '../services/api'
import { useToast } from '../context/ToastContext'
import './Exports.css'

function downloadCsvText(csvContent: string, fromDate: string, toDate: string) {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `approved_transactions_${fromDate}_to_${toDate}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

const Exports = () => {
  const [showExportModal, setShowExportModal] = useState(false)
  const [exportFromDate, setExportFromDate] = useState('')
  const [exportToDate, setExportToDate] = useState('')
  const [exportRecordCount, setExportRecordCount] = useState<number | null>(null)
  const [exportLoading, setExportLoading] = useState(false)
  const [exportError, setExportError] = useState<string | null>(null)
  const [lastExportCsv, setLastExportCsv] = useState<string | null>(null)
  const { showToast } = useToast()

  const [history, setHistory] = useState<ExportHistory[]>([])
  const [historyLoading, setHistoryLoading] = useState(true)

  const fetchHistory = async () => {
    try {
      setHistoryLoading(true)
      const data = await getExportHistory()
      setHistory(data)
    } catch (error) {
      console.error('Failed to fetch export history', error)
    } finally {
      setHistoryLoading(false)
    }
  }

  useState(() => {
    fetchHistory()
  })

  const handleLoadExportRecords = async () => {
    if (!exportFromDate || !exportToDate) {
      setExportError('Please select both From date and To date.')
      return
    }
    const from = new Date(exportFromDate)
    const to = new Date(exportToDate)
    if (from > to) {
      setExportError('From date must be on or before To date.')
      return
    }
    setExportError(null)
    setExportRecordCount(null)
    setLastExportCsv(null)
    setExportLoading(true)
    try {
      const startDateTime = `${exportFromDate}T00:00:00`
      const endDateTime = `${exportToDate}T23:59:59`

      const blob = await downloadWeeklyApprovedLoansCsv({
        startDate: startDateTime,
        endDate: endDateTime,
      })

      const text = await blob.text()
      const lines = text.split('\n').filter((line) => line.trim().length > 0)
      const approvedCount = Math.max(0, lines.length - 1) // subtract header – count is based on actual CSV rows

      setLastExportCsv(text)
      setExportRecordCount(approvedCount)
    } catch (e) {
      // Surface backend issues clearly to the admin
      const message =
        e instanceof Error
          ? `Failed to load CSV from backend: ${e.message}`
          : 'Failed to load CSV from backend.'
      setExportError(message)
    } finally {
      setExportLoading(false)
    }
  }

  const handleExportCsv = () => {
    if (!lastExportCsv || !exportFromDate || !exportToDate) return

    // Download the CSV we already fetched from backend
    downloadCsvText(lastExportCsv, exportFromDate, exportToDate)

    requestAnimationFrame(() => {
      showToast('Export downloaded from backend', 'success')
      // Refresh history after a short delay to ensure backend has recorded it
      setTimeout(fetchHistory, 1000)
    })
  }

  const closeExportModal = () => {
    setShowExportModal(false)
    setExportFromDate('')
    setExportToDate('')
    setExportRecordCount(null)
    setExportError(null)
  }

  return (
    <div className="exports-page">
      <div className="page-header">
        <div className="header-content">
          <h1>Exports</h1>
        </div>
      </div>

      <div className="exports-hero-section">
        <div className="exports-hero-card premium-card">
          <div className="hero-icon-wrapper">
            <FileDown size={48} />
          </div>
          <h2>Download Transaction Reports</h2>
          <p className="hero-description">
            Select a date range to generate and download a CSV report of all <strong>approved</strong> transactions.
            This file can be used for accounting, auditing, or importing into other systems.
            <br />
            Please note that entries are picked based on the approved date.
          </p>
          <button
            type="button"
            className="hero-export-btn"
            onClick={() => setShowExportModal(true)}
          >
            <FileUp size={20} />
            Start Export
          </button>
        </div>
      </div>

      <div className="export-history-section">
        <div className="section-header">
          <h2><History size={24} /> Export History</h2>
        </div>

        <div className="history-table-container premium-card">
          {historyLoading ? (
            <div className="history-loading">
              <Loader2 size={32} className="spin" />
              <p>Loading history...</p>
            </div>
          ) : history.length === 0 ? (
            <div className="history-empty">
              <p>No export history found.</p>
            </div>
          ) : (
            <table className="history-table">
              <thead>
                <tr>
                  <th>From Date</th>
                  <th>To Date</th>
                  <th>Exported At</th>
                </tr>
              </thead>
              <tbody>
                {history.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div className="date-cell">
                        <Calendar size={16} />
                        {new Date(item.fromDate).toLocaleDateString()}
                      </div>
                    </td>
                    <td>
                      <div className="date-cell">
                        <Calendar size={16} />
                        {new Date(item.toDate).toLocaleDateString()}
                      </div>
                    </td>
                    <td>
                      {new Date(item.exportedAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {showExportModal && (
        <div className="export-modal-overlay" onClick={closeExportModal}>
          <div className="export-modal-content premium-card" onClick={(e) => e.stopPropagation()}>
            <div className="export-modal-header">
              <h2>Export by date range</h2>
              <button type="button" className="export-modal-close" onClick={closeExportModal} title="Close">
                <X size={24} />
              </button>
            </div>
            <div className="export-modal-body">
              <p className="export-modal-desc">Choose a date range to load approved records, then export as CSV.</p>
              <div className="export-date-fields">
                <div className="export-field">
                  <label htmlFor="export-from">From date</label>
                  <input
                    id="export-from"
                    type="date"
                    value={exportFromDate}
                    onChange={(e) => setExportFromDate(e.target.value)}
                    className="export-date-input"
                  />
                </div>
                <div className="export-field">
                  <label htmlFor="export-to">To date</label>
                  <input
                    id="export-to"
                    type="date"
                    value={exportToDate}
                    onChange={(e) => setExportToDate(e.target.value)}
                    className="export-date-input"
                  />
                </div>
              </div>
              {exportError && <p className="export-error">{exportError}</p>}
              <div className="export-actions">
                <button
                  type="button"
                  className="export-load-btn"
                  onClick={handleLoadExportRecords}
                  disabled={exportLoading}
                >
                  {exportLoading ? (
                    <>
                      <Loader2 size={18} className="spin" />
                      Loading…
                    </>
                  ) : (
                    'Load records'
                  )}
                </button>
              </div>
              {exportRecordCount !== null && (
                <div className="export-result">
                  <p className="export-result-count">
                    Found <strong>{exportRecordCount}</strong> approved record{exportRecordCount !== 1 ? 's' : ''} in this period.
                  </p>
                  <button
                    type="button"
                    className="export-download-btn"
                    onClick={handleExportCsv}
                    disabled={exportRecordCount === 0}
                  >
                    <FileDown size={18} />
                    Export CSV
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Exports
