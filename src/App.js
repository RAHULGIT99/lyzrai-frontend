import { useMemo, useState } from 'react';
import './App.css';

const DEFAULT_API_BASE_URL = 'https://rahulbro123-lyzrai-backend.hf.space';

function App() {
  const [username, setUsername] = useState('');
  const [repo, setRepo] = useState('');
  const [token, setToken] = useState('');
  const [prs, setPrs] = useState([]);
  const [selected, setSelected] = useState({});
  const [loadingPrs, setLoadingPrs] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [results, setResults] = useState(null);

  const apiBaseUrl = useMemo(() => {
    return process.env.REACT_APP_API_BASE_URL || DEFAULT_API_BASE_URL;
  }, []);

  const handleFetchPrs = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    setResults(null);

    if (!repo.trim()) {
      setError('Repository is required (format: owner/name).');
      return;
    }

    setLoadingPrs(true);
    try {
      const requestPayload = { repo: repo.trim() };
      if (username.trim()) {
        requestPayload.username = username.trim();
      }
      if (token.trim()) {
        requestPayload.token = token.trim();
      }

      const response = await fetch(`${apiBaseUrl}/prs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestPayload),
      });

      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload.detail || 'Failed to fetch pull requests.');
      }

      const data = await response.json();
      setPrs(data.pull_requests || []);
      setSelected({});
      setMessage('Select the pull requests you want to review.');
    } catch (fetchError) {
      setError(fetchError.message);
      setPrs([]);
    } finally {
      setLoadingPrs(false);
    }
  };

  const handleToggle = (number) => {
    setSelected((prev) => ({
      ...prev,
      [number]: !prev[number],
    }));
  };

  const handleSubmitReviews = async () => {
    setError('');
    setMessage('');
    setResults(null);

    const selectedNumbers = Object.entries(selected)
      .filter(([, isChecked]) => isChecked)
      .map(([key]) => Number(key));

    if (!repo.trim()) {
      setError('Repository is required (format: owner/name).');
      return;
    }

    if (!selectedNumbers.length) {
      setError('Select at least one pull request before submitting reviews.');
      return;
    }

    setSubmitting(true);
    try {
      const requestPayload = { repo: repo.trim(), pull_request_numbers: selectedNumbers };
      if (token.trim()) {
        requestPayload.token = token.trim();
      }

      const response = await fetch(`${apiBaseUrl}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestPayload),
      });

      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload.detail || 'Failed to submit reviews.');
      }

      const data = await response.json();
      setResults(data.results || []);
      setMessage('Completed. Review results are shown below.');
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="app-root">
      <header className="app-header">
        <h1>Lyzr Pull Request Reviewer</h1>
        <p className="app-subtitle">
          Provide your GitHub details, fetch open pull requests, and choose which ones should receive automated reviews.
        </p>
      </header>

      <main className="app-main">
        <form className="credentials-form" onSubmit={handleFetchPrs}>
          <div className="form-field">
            <label htmlFor="username">GitHub Username</label>
            <input
              id="username"
              type="text"
              placeholder="e.g., RAHULGIT99"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
            />
          </div>

          <div className="form-field">
            <label htmlFor="token">GitHub Token (optional)</label>
            <input
              id="token"
              type="password"
              placeholder="Paste a fine-grained PAT for custom repos"
              value={token}
              onChange={(event) => setToken(event.target.value)}
            />
          </div>

          <div className="form-field">
            <label htmlFor="repo">Repository (owner/name)</label>
            <input
              id="repo"
              type="text"
              placeholder="e.g., RAHULGIT99/assignment"
              value={repo}
              onChange={(event) => setRepo(event.target.value)}
              required
            />
          </div>

          <button type="submit" className="primary" disabled={loadingPrs}>
            {loadingPrs ? 'Loading pull requests…' : 'Fetch Pull Requests'}
          </button>
        </form>

        {loadingPrs && <div className="status info">Fetching pull requests. Please wait…</div>}

        {error && <div className="status error">{error}</div>}
        {message && !loadingPrs && !submitting && <div className="status success">{message}</div>}

        {prs.length > 0 && (
          <section className="pr-section">
            <h2>Select Pull Requests</h2>
            <div className="pr-list">
              {prs.map((pr) => (
                <label key={pr.number} className="pr-item">
                  <input
                    type="checkbox"
                    checked={Boolean(selected[pr.number])}
                    onChange={() => handleToggle(pr.number)}
                  />
                  <span>
                    <strong>{pr.title}</strong>
                    <small>#{pr.number} · {pr.author}</small>
                  </span>
                </label>
              ))}
            </div>

            <button
              type="button"
              className="primary"
              disabled={submitting}
              onClick={handleSubmitReviews}
            >
              {submitting ? 'Posting reviews…' : 'Submit Selected Reviews'}
            </button>
          </section>
        )}

        {submitting && <div className="status info">Generating reviews and posting comments…</div>}

        {results && (
          <section className="results-section">
            <h2>Review Results</h2>
            <ul>
              {results.map((item) => (
                <li key={item.number} className={`result-item ${item.status}`}>
                  <div className="result-title">{item.comment_title || `PR #${item.number}`}</div>
                  <div className="result-status">Status: {item.status}</div>
                  {item.status === 'comment_posted' && item.comment_body && (
                    <details className="result-comment">
                      <summary>View comment</summary>
                      <pre>{item.comment_body}</pre>
                    </details>
                  )}
                  {item.message && <div className="result-message">{item.message}</div>}
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </div>
  );
}

export default App;
