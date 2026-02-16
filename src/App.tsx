import { useState } from 'react'
import './App.css'

const fuelTypeOptions = ['Petrol', 'Diesel', 'Custom'] as const
const roundingOptions = [
  { label: '₹1', value: 1 },
  { label: '₹5', value: 5 },
  { label: '₹10', value: 10 },
  { label: '₹50', value: 50 },
]

const metricBlocks = [
  { label: 'Calc target', value: '< 30s' },
  { label: 'Accuracy', value: '> 95%' },
  { label: 'Share action', value: '> 40%' },
]

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(value)

const formatLiters = (value: number) => `${value.toFixed(2)} L`

const detectionCooldownMs = 30_000

const fuelPriceApiBase = import.meta.env.VITE_FUEL_PRICE_API_BASE

const buildFuelPriceUrl = (lat: number, lon: number) => {
  if (!fuelPriceApiBase) return null
  try {
    const url = new URL(fuelPriceApiBase)
    url.searchParams.set('lat', lat.toFixed(5))
    url.searchParams.set('lon', lon.toFixed(5))
    url.searchParams.set('currency', 'INR')
    url.searchParams.set('precision', '2')
    return url.toString()
  } catch {
    return null
  }
}

const parsePriceResponse = async (response: Response) => {
  const body = (await response.json()) as Record<string, unknown>
  const value = body.price ?? body.fuel ?? body.value
  if (typeof value !== 'number') {
    throw new Error('Provider responded without a numeric price')
  }
  return value
}

const fallbackPriceForLocation = (lat: number) => 110 + Math.abs(lat % 5)

function App() {
  const [distance, setDistance] = useState('210')
  const [mileage, setMileage] = useState('17')
  const [fuelPrice, setFuelPrice] = useState('120')
  const [fuelType, setFuelType] = useState<typeof fuelTypeOptions[number]>('Petrol')
  const [customFuelType, setCustomFuelType] = useState('Ultra Plus')
  const [people, setPeople] = useState(4)
  const [includeOwner, setIncludeOwner] = useState(true)
  const [rounding, setRounding] = useState(roundingOptions[1].value)
  const [gpsState, setGpsState] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [gpsMessage, setGpsMessage] = useState('Manual fuel price')
  const [lastDetectionTime, setLastDetectionTime] = useState<number | null>(null)
  const [lastDetectionPrice, setLastDetectionPrice] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState('—')
  const [copyStatus, setCopyStatus] = useState('Copy summary')

  const parsedDistance = Number(distance)
  const parsedMileage = Number(mileage)
  const parsedFuelPrice = Number(fuelPrice)
  const passengerCount = Math.max(1, Math.round(Math.abs(people)))
  const shareCount = includeOwner ? passengerCount : Math.max(1, passengerCount - 1)

  const isValidInputs =
    parsedDistance > 0 && parsedMileage > 0 && parsedFuelPrice > 0 && shareCount > 0

  const fuelNeeded = isValidInputs ? parsedDistance / parsedMileage : 0
  const totalCost = isValidInputs ? fuelNeeded * parsedFuelPrice : 0
  const perPersonRaw = isValidInputs ? totalCost / shareCount : 0
  const perPersonRounded = rounding
    ? Math.ceil(perPersonRaw / rounding) * rounding
    : perPersonRaw

  const selectedFuelLabel =
    fuelType === 'Custom' ? customFuelType || 'Custom blend' : fuelType

  const summaryText = isValidInputs
    ? `Splitter Trip\nDistance: ${parsedDistance} km\nMileage: ${parsedMileage} km/l\nFuel price: ${parsedFuelPrice.toFixed(
        2,
      )}\nFuel type: ${selectedFuelLabel}\nPeople sharing: ${shareCount}\nPer person: ${formatCurrency(
        perPersonRounded,
      )}`
    : 'Splitter needs complete inputs to summarize the trip.'

  const handleCopy = async () => {
    if (!isValidInputs || typeof navigator === 'undefined' || !navigator.clipboard) {
      setCopyStatus('Need valid inputs')
      return
    }
    try {
      await navigator.clipboard.writeText(summaryText)
      setCopyStatus('Copied!')
      setTimeout(() => setCopyStatus('Copy summary'), 1500)
    } catch {
      setCopyStatus('Copy failed')
    }
  }

  const handleShare = async () => {
    if (!isValidInputs || typeof navigator === 'undefined' || !navigator.share) {
      handleCopy()
      return
    }
    try {
      await navigator.share({
        title: 'Splitter Fuel Share',
        text: summaryText,
      })
    } catch {
      handleCopy()
    }
  }

  const markDetectionSuccess = (price: number, message: string) => {
    const priceString = price.toFixed(2)
    setFuelPrice(priceString)
    setLastDetectionPrice(priceString)
    setLastDetectionTime(Date.now())
    setGpsState('success')
    setGpsMessage(message)
  }

  const handleDetectPrice = () => {
    const now = Date.now()
    if (lastDetectionTime && now - lastDetectionTime < detectionCooldownMs) {
      const waitSeconds = Math.ceil((detectionCooldownMs - (now - lastDetectionTime)) / 1000)
      const priceLabel = lastDetectionPrice ? `₹${lastDetectionPrice} locked • ` : ''
      setGpsState('success')
      setGpsMessage(`${priceLabel}try again in ${waitSeconds}s`)
      return
    }

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsState('error')
      setGpsMessage('Geolocation unavailable')
      return
    }

    setGpsState('loading')
    setGpsMessage('Finding coordinates…')

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords
        const endpoint = buildFuelPriceUrl(latitude, longitude)

        if (!endpoint) {
          const fallback = fallbackPriceForLocation(latitude)
          markDetectionSuccess(fallback, 'Manual price (no provider configured)')
          return
        }

        try {
          const response = await fetch(endpoint, {
            headers: {
              Accept: 'application/json',
            },
          })
          if (!response.ok) {
            throw new Error('Provider error')
          }
          const value = await parsePriceResponse(response)
          markDetectionSuccess(value, 'Live local fuel price locked')
        } catch (error) {
          console.error('[Splitter] fuel price lookup failed', error)
          const fallback = fallbackPriceForLocation(latitude)
          setFuelPrice(fallback.toFixed(2))
          setGpsState('error')
          setGpsMessage('Provider lookup failed (using placeholder)')
        }
      },
      (error) => {
        setGpsState('error')
        setGpsMessage(error.message || 'Location denied')
      },
      { enableHighAccuracy: false, timeout: 8000 },
    )
  }

  const handleCalculate = () => {
    setLastUpdated(new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }))
  }

  return (
    <div className="page">
      <div className="drift drift-one" aria-hidden />
      <div className="drift drift-two" aria-hidden />
      <main className="shell">
        <section className="info-panel">
          <p className="eyebrow">Splitter — Trip Fuel Split Calculator</p>
          <h1>Split fuel cost with silent clarity.</h1>
          <p className="lede">
            Enter the essentials, lock the numbers, and let Splitter illustrate each passenger’s
            share. Designed for road trips, shared commutes, and impromptu drives.
          </p>
          <div className="metric-grid">
            {metricBlocks.map((metric) => (
              <article key={metric.label}>
                <p className="metric-label">{metric.label}</p>
                <p className="metric-value">{metric.value}</p>
              </article>
            ))}
          </div>
          <div className="info-pill">
            <p>
              Transparent breakdown, mobile-first speed, and a share-ready summary that fits inside
              messaging apps.
            </p>
            <div className="info-pill__badge">WCAG AA</div>
          </div>
        </section>

        <section className="calculator-card">
          <div className="card-header">
            <div>
              <p className="eyebrow">Inputs</p>
              <h2>Trip details</h2>
            </div>
            <div className="card-header__actions">
              <button
                type="button"
                className={`ghost ${gpsState === 'loading' ? 'ghost--loading' : ''}`}
                onClick={handleDetectPrice}
                disabled={gpsState === 'loading'}
                aria-busy={gpsState === 'loading'}
              >
                {gpsState === 'loading' ? 'Detecting price…' : 'Detect fuel price'}
              </button>
              <span className={`gps-hint gps-hint--${gpsState}`}>{gpsMessage}</span>
            </div>
          </div>

          <div className="input-grid">
            <label>
              <span>Distance (km)</span>
              <input
                type="number"
                min={0}
                step={1}
                value={distance}
                onChange={(event) => setDistance(event.target.value)}
                placeholder="e.g., 210"
              />
            </label>
            <label>
              <span>Mileage (km / l)</span>
              <input
                type="number"
                min={0}
                step={0.1}
                value={mileage}
                onChange={(event) => setMileage(event.target.value)}
                placeholder="e.g., 17"
              />
            </label>
            <label>
              <span>Fuel price (INR / l)</span>
              <input
                type="number"
                min={0}
                step={0.5}
                value={fuelPrice}
                onChange={(event) => setFuelPrice(event.target.value)}
                placeholder="e.g., 120.00"
              />
            </label>
            <label>
              <span>Passengers</span>
              <input
                type="number"
                min={1}
                max={10}
                step={1}
                value={people}
                onChange={(event) => {
                  const nextValue = Number(event.target.value)
                  setPeople(Number.isNaN(nextValue) ? 1 : nextValue)
                }}
              />
            </label>
          </div>

          <div className="fuel-type">
            {fuelTypeOptions.map((option) => (
              <button
                type="button"
                key={option}
                className={`fuel-chip ${fuelType === option ? 'fuel-chip--active' : ''}`}
                onClick={() => setFuelType(option)}
              >
                {option}
              </button>
            ))}
            {fuelType === 'Custom' && (
              <input
                type="text"
                className="custom-fuel"
                value={customFuelType}
                onChange={(event) => setCustomFuelType(event.target.value)}
                placeholder="Blend name"
              />
            )}
          </div>

          <div className="split-options">
            <label className="switch">
              <input
                type="checkbox"
                checked={includeOwner}
                onChange={(event) => setIncludeOwner(event.target.checked)}
              />
              <span /> Include vehicle owner
            </label>
            <div className="rounding">
              <span className="label">Round to</span>
              <div className="rounding-chips">
                {roundingOptions.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    className={`rounding-chip ${rounding === option.value ? 'rounding-chip--active' : ''}`}
                    onClick={() => setRounding(option.value)}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="calc-divider" />

          <div className="results">
            <div className="results__header">
              <p className="eyebrow">Results</p>
              <button type="button" className="cta" onClick={handleCalculate}>
                Calculate split
              </button>
            </div>
            <div className="result-grid">
              <article>
                <p className="label">Fuel needed</p>
                <p className="value">{formatLiters(fuelNeeded)}</p>
              </article>
              <article>
                <p className="label">Total cost</p>
                <p className="value">{formatCurrency(totalCost)}</p>
              </article>
              <article>
                <p className="label">Per person</p>
                <p className="value">{formatCurrency(perPersonRounded)}</p>
              </article>
            </div>
            {!isValidInputs && (
              <p className="warning">Complete the inputs above to unlock the split.</p>
            )}
            <div className="breakdown">
              <div>
                <span>Distance</span>
                <strong>{parsedDistance ? `${parsedDistance} km` : '—'}</strong>
              </div>
              <div>
                <span>Mileage</span>
                <strong>{parsedMileage ? `${parsedMileage} km/l` : '—'}</strong>
              </div>
              <div>
                <span>Fuel type</span>
                <strong>{selectedFuelLabel}</strong>
              </div>
              <div>
                <span>People sharing</span>
                <strong>{shareCount}</strong>
              </div>
              <div>
                <span>Rounding</span>
                <strong>₹{rounding}</strong>
              </div>
            </div>
            <div className="actions">
              <button type="button" className="secondary" onClick={handleCopy}>
                {copyStatus}
              </button>
              <button type="button" className="ghost-cta" onClick={handleShare}>
                Share summary
              </button>
            </div>
            <p className="timestamp">Last refreshed: {lastUpdated}</p>
          </div>
        </section>
      </main>
    </div>
  )
}

export default App
