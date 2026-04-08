import './Login.css';
import { GoogleLogin } from '@react-oauth/google';

/**
 * Login page with Google SSO.
 *
 * @param {Object} props
 * @param {Function} props.onLogin - Called with the Google credential response on success.
 * @param {Function} [props.onError] - Called with an error message string on failure.
 */
export default function Login({ onLogin, onError }) {
  return (
    <div style={styles.wrapper}>
      {/* Background orbs */}
      <div className="glow-orb" style={styles.orbBlue} />
      <div className="glow-orb" style={{ ...styles.orbBlue, ...styles.orbIndigo, animationDelay: '2s' }} />

      {/* Card */}
      <div className="login-card" style={styles.card}>
        <div style={styles.logoRing}>
          <img
            src={process.env.PUBLIC_URL + '/1755258696512.jpg'}
            alt="Viritrium Logo"
            style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 'inherit' }}
          />
        </div>

        <div style={styles.eyebrow}>Viritrium Analytics</div>
        <h1 style={styles.heading}>ASIN Performance Tracker</h1>
        <p style={styles.subtext}>
          Sign in with your <span style={styles.highlight}>@viritrium.com</span> account to access the dashboard.
        </p>

        <div style={styles.divider} />

        <div style={styles.buttonWrap}>
          <GoogleLogin
            onSuccess={onLogin}
            onError={() => onError?.('Sign-in failed. Please try again.')}
            theme="filled_black"
            size="large"
            shape="rectangular"
            text="signin_with_google"
            width="300"
          />
        </div>

        <p style={styles.footer}>Access restricted to Viritrium team members.</p>
      </div>
    </div>
  );
}

const styles = {
  wrapper: {
    fontFamily: "'DM Sans', system-ui, sans-serif",
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '100vh',
    background: '#080C18',
    position: 'relative',
    overflow: 'hidden',
  },
  orbBlue: {
    position: 'absolute',
    width: 500,
    height: 500,
    borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(28,110,242,0.18) 0%, transparent 70%)',
    top: '-100px',
    left: '-100px',
    pointerEvents: 'none',
  },
  orbIndigo: {
    background: 'radial-gradient(circle, rgba(79,70,229,0.15) 0%, transparent 70%)',
    top: 'auto',
    left: 'auto',
    bottom: '-120px',
    right: '-80px',
  },
  card: {
    position: 'relative',
    zIndex: 1,
    background: 'linear-gradient(145deg, #111627 0%, #0D1120 100%)',
    border: '1px solid rgba(255,255,255,0.07)',
    borderRadius: 24,
    padding: '48px 44px 40px',
    width: '100%',
    maxWidth: 400,
    textAlign: 'center',
    boxShadow: '0 32px 80px rgba(0,0,0,0.5), 0 0 0 1px rgba(28,110,242,0.08)',
  },
  logoRing: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 64,
    height: 64,
    borderRadius: 18,
    background: 'rgba(28,110,242,0.1)',
    border: '1px solid rgba(28,110,242,0.25)',
    marginBottom: 24,
  },
  eyebrow: {
    fontSize: 16,
    fontWeight: 700,
    color: '#1C6EF2',
    textTransform: 'uppercase',
    letterSpacing: '0.14em',
    marginBottom: 10,
  },
  heading: {
    fontSize: 22,
    fontWeight: 700,
    color: '#F1F5F9',
    letterSpacing: '-0.02em',
    lineHeight: 1.3,
    marginBottom: 12,
  },
  subtext: {
    fontSize: 13.5,
    color: '#5F6D83',
    lineHeight: 1.7,
    marginBottom: 0,
  },
  highlight: {
    color: '#60A5FA',
    fontWeight: 600,
  },
  divider: {
    height: 1,
    background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.06), transparent)',
    margin: '28px 0',
  },
  buttonWrap: {
    display: 'flex',
    justifyContent: 'center',
    marginBottom: 24,
  },
  footer: {
    fontSize: 11.5,
    color: '#2D3548',
    letterSpacing: '0.02em',
  },
};
