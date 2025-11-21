import React, { useState } from 'react';
import { CreditCard, Banknote, Wallet, Zap, Lock, CheckCircle, Globe, QrCode } from 'lucide-react';

// --- Custom Styles for Complex Styling (Animations, Pseudo-Classes) ---
const GlobalStyles = () => (
    <style jsx="true">{`
    body, html { margin: 0; padding: 0; height: 100%; overflow-x: hidden; }
    @keyframes gradient-animation { 0% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } 100% { background-position: 0% 50%; } }
    .animated-bg { font-family: 'Inter', sans-serif; background: linear-gradient(-45deg, #6366f1, #3b82f6, #06b6d4, #10b981); background-size: 400% 400%; animation: gradient-animation 15s ease infinite; }
    .sidebar-item:hover { background-color: #f3f4f6; }
    .pay-button:hover { box-shadow: 0 10px 15px -3px rgba(59, 130, 246, 0.6), 0 4px 6px -4px rgba(59, 130, 246, 0.4); background: linear-gradient(to right, #1d4ed8, #1e40af); transform: scale(1.01); }
    .pay-button:active { transform: scale(0.98); }
    .input-style:focus { outline: 2px solid #3b82f6; border-color: #3b82f6; }
    .shadow-main { box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.2), 0 10px 10px -5px rgba(0, 0, 0, 0.04); }
    .shadow-blue-lg { box-shadow: 0 10px 15px -3px rgba(59, 130, 246, 0.5), 0 4px 6px -4px rgba(59, 130, 246, 0.2); }
    .vpa-mode-btn-active, .qr-mode-btn-active { background-color: white !important; box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06); color: #2563EB !important; }
    .vpa-mode-btn:hover, .qr-mode-btn:hover { background-color: #e5e7eb; }
    @media (min-width: 768px) { .card-fields-group { gap: 24px !important; } }
    @media (max-width: 767px) { .card-fields-group { flex-direction: column; gap: 12px !important; } .card-field-half { width: 100% !important; } }
  `}</style>
);

// DevDasPay Logo
const DevDasPayLogo = () => (
    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '3rem', fontWeight: 800 }}>
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '32px', height: '32px' }}>
            <defs>
                <linearGradient id="payGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" style={{ stopColor: "#2563EB", stopOpacity: 1 }} />
                    <stop offset="100%" style={{ stopColor: "#06B6D4", stopOpacity: 1 }} />
                </linearGradient>
            </defs>
            <path d="M3 12L7 16L12 8L17 16L21 12" stroke="url(#payGradient)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M3 16L7 20L12 12L17 20L21 16" stroke="#3b82f6" strokeWidth="1" strokeOpacity="0.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <div style={{ display: 'flex', lineHeight: 1, transform: 'translateY(-3px)' }}>
            <span style={{ fontWeight: 900, letterSpacing: '-0.05em', color: '#ffffff' }}>Dev</span>
            <span style={{ fontWeight: 300, letterSpacing: '-0.025em', color: '#2563EB', position: 'relative', top: '1px' }}>DasPay</span>
        </div>
    </div>
);

// Payment method list item
const PaymentMethod = ({ icon: Icon, title, subtitle, isActive, onClick }) => (
    <div
        className={`sidebar-item ${isActive ? 'active-method-highlight' : ''}`}
        style={{
            display: 'flex',
            alignItems: 'flex-start',
            padding: '20px',
            cursor: 'pointer',
            transition: 'all 300ms',
            position: 'relative',
            backgroundColor: isActive ? '#fff' : '#f9fafb',
            color: isActive ? '#1e40af' : '#4b5563',
            boxShadow: isActive ? '0 4px 6px -1px rgba(0,0,0,0.1), 0 2px 4px -2px rgba(0,0,0,0.05)' : 'none',
        }}
        onClick={onClick}
    >
        <Icon style={{ width: '24px', height: '24px', marginRight: '16px', color: isActive ? '#2563EB' : '#374151' }} />
        <div>
            <h3 style={{ fontWeight: 600, fontSize: '1rem', marginBottom: '2px' }}>{title}</h3>
            <p style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '2px' }}>{subtitle}</p>
        </div>
    </div>
);

// Small modal utility
const showMessageBox = (title, message, buttonBgColor, titleColor) => {
    const existing = document.getElementById('__devdaspay_modal');
    if (existing) existing.remove();

    const messageBox = document.createElement('div');
    messageBox.id = '__devdaspay_modal';
    messageBox.style.cssText = `position: fixed; inset: 0; background: rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center; z-index: 50;`;
    const closeModal = () => messageBox.remove();
    messageBox.innerHTML = `
    <div style="background: white; padding: 32px; border-radius: 12px; box-shadow: 0 20px 25px rgba(0,0,0,0.25); max-width: 384px; text-align: center;">
      <p style="font-size: 1.125rem; font-weight: 700; color: ${titleColor}; margin-bottom: 16px;">${title}</p>
      <p style="color: #374151;">${message}</p>
      <button id="__devdaspay_close" style="margin-top: 24px; width: 100%; padding: 12px; background: ${buttonBgColor}; color: white; border-radius: 8px; font-weight: 600; transition: opacity 300ms;">OK</button>
    </div>
  `;
    document.body.appendChild(messageBox);
    document.getElementById('__devdaspay_close').onclick = closeModal;
};

// MODEL URL (local path from your uploaded file)
// Using exact uploaded path so your backend (server) can access it.
const MODEL_FILE_URL = "file:///mnt/data/rf_model.pkl";

// Reusable input style
const InputStyle = {
    width: '100%', padding: '16px', border: '1px solid #e5e7eb', borderRadius: '12px', boxShadow: 'inset 0 2px 4px 0 rgba(0, 0, 0, 0.06)', backgroundColor: '#f9fafb',
    transition: 'all 200ms', fontSize: '1rem', outline: 'none', boxSizing: 'border-box'
};

// ----------------- Form Components receive `onPay` prop -----------------
const CardPaymentForm = ({ amount, onPay }) => (
    <div style={{ padding: '24px 40px', display: 'flex', flexDirection: 'column', gap: '32px' }}>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#1f2937', paddingBottom: '16px', borderBottom: '1px solid #f3f4f6' }}>Pay with Card</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div>
                <label htmlFor="cardNumber" style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, color: '#4b5563', marginBottom: '8px' }}>Card Number</label>
                <input type="text" id="cardNumber" className="input-style" style={InputStyle} placeholder="XXXX XXXX XXXX XXXX" maxLength="19" aria-label="Card Number Input" />
            </div>

            <div className="card-fields-group" style={{ display: 'flex', gap: '24px', alignItems: 'center' }}>
                <div className="card-field-half" style={{ flex: '1 1 0', minWidth: 0 }}>
                    <label htmlFor="expiryDate" style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, color: '#4b5563', marginBottom: '8px' }}>Expiry Date</label>
                    <input type="text" id="expiryDate" className="input-style" style={InputStyle} placeholder="MM / YY" maxLength="5" aria-label="Expiry Date Input" />
                </div>
                <div className="card-field-half" style={{ flex: '1 1 0', minWidth: 0 }}>
                    <label htmlFor="cvv" style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, color: '#4b5563', marginBottom: '8px' }}>CVV</label>
                    <div style={{ position: 'relative' }}>
                        <input type="password" id="cvv" className="input-style" style={{ ...InputStyle, paddingRight: '56px' }} placeholder="***" maxLength="4" aria-label="CVV Input" />
                        <Lock style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', width: '16px', height: '16px', color: '#9ca3af' }} />
                    </div>
                </div>
            </div>

            <div>
                <label htmlFor="cardholderName" style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, color: '#4b5563', marginBottom: '8px' }}>Cardholder's Name</label>
                <input type="text" id="cardholderName" className="input-style" style={InputStyle} placeholder="Name on Card" aria-label="Cardholder's Name Input" />
            </div>
        </div>

        <button
            className="pay-button"
            style={{
                width: '100%', padding: '16px', background: 'linear-gradient(to right, #2563eb, #1d4ed8)', color: 'white', fontWeight: 800, fontSize: '1.125rem',
                borderRadius: '12px', border: 'none', cursor: 'pointer', boxShadow: '0 10px 15px -3px rgba(59, 130, 246, 0.4), 0 4px 6px -4px rgba(59, 130, 246, 0.2)', transition: 'all 300ms'
            }}
            onClick={() => onPay(amount)}
            aria-label="Pay Now Button"
        >
            PAY NOW
        </button>

        <div style={{ display: 'flex', alignItems: 'center', fontSize: '0.75rem', color: '#6b7280', paddingTop: '24px', borderTop: '1px solid #f3f4f6', justifyContent: 'center' }}>
            <CheckCircle style={{ width: '16px', height: '16px', marginRight: '8px', color: '#10b981' }} />
            <p style={{ margin: 0 }}>Your connection is secured with 256-bit encryption by DevDasPay.</p>
        </div>
    </div>
);

const NetbankingForm = ({ amount, onPay }) => {
    const [selectedBank, setSelectedBank] = useState('');
    const banks = ['HDFC Bank', 'ICICI Bank', 'Axis Bank', 'State Bank of India', 'Kotak Bank'];
    const isBankSelected = !!selectedBank;
    const btnStyle = {
        width: '100%', padding: '16px', color: 'white', fontWeight: 800, fontSize: '1.125rem',
        borderRadius: '12px', border: 'none', cursor: isBankSelected ? 'pointer' : 'not-allowed',
        transition: 'all 300ms', backgroundColor: isBankSelected ? '#2563eb' : '#9ca3af',
        background: isBankSelected ? 'linear-gradient(to right, #2563eb, #1d4ed8)' : '#9ca3af', boxShadow: isBankSelected ? '0 10px 15px -3px rgba(59, 130, 246, 0.4)' : 'none',
    };

    return (
        <div style={{ padding: '24px 40px', display: 'flex', flexDirection: 'column', gap: '32px' }}>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#1f2937', paddingBottom: '16px', borderBottom: '1px solid #f3f4f6' }}>Pay with Netbanking</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <label htmlFor="bankSelect" style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, color: '#4b5563', marginBottom: '8px' }}>Select Your Bank</label>
                <select id="bankSelect" value={selectedBank} onChange={(e) => setSelectedBank(e.target.value)} className="input-style" style={{ ...InputStyle, backgroundColor: 'white', appearance: 'none', paddingRight: '48px' }} aria-label="Select Bank">
                    <option value="" disabled>Choose a bank for secure login</option>
                    {banks.map((bank) => <option key={bank} value={bank}>{bank}</option>)}
                    <option value="other">Other Banks</option>
                </select>

                <div style={{ marginTop: '24px', padding: '20px', backgroundColor: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '12px', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
                    <p style={{ fontSize: '0.875rem', color: '#1e40af', fontWeight: 500, margin: 0 }}>
                        You will be securely redirected to the login page of <b>{selectedBank || 'your chosen bank'}</b>.
                    </p>
                </div>
            </div>

            <button className={isBankSelected ? 'pay-button' : ''} style={btnStyle} onClick={() => isBankSelected && onPay(amount)} disabled={!isBankSelected} aria-label="Proceed to Bank">
                PROCEED TO BANK
            </button>

            <div style={{ display: 'flex', alignItems: 'center', fontSize: '0.75rem', color: '#6b7280', paddingTop: '24px', borderTop: '1px solid #f3f4f6', justifyContent: 'center' }}>
                <Banknote style={{ width: '16px', height: '16px', marginRight: '8px', color: '#6b7280' }} />
                <p style={{ margin: 0 }}>Use your Internet Banking credentials to complete the transaction.</p>
            </div>
        </div>
    );
};

const WalletForm = ({ amount, onPay }) => {
    const [selectedWallet, setSelectedWallet] = useState('');
    const wallets = ['Paytm', 'PhonePe', 'OlaMoney', 'Freecharge'];
    const isWalletSelected = !!selectedWallet;
    const btnStyle = {
        width: '100%', padding: '16px', color: 'white', fontWeight: 800, fontSize: '1.125rem',
        borderRadius: '12px', border: 'none', cursor: isWalletSelected ? 'pointer' : 'not-allowed',
        transition: 'all 300ms', backgroundColor: isWalletSelected ? '#2563eb' : '#9ca3af',
        background: isWalletSelected ? 'linear-gradient(to right, #2563eb, #1d4ed8)' : '#9ca3af', boxShadow: isWalletSelected ? '0 10px 15px -3px rgba(59, 130, 246, 0.4)' : 'none',
    };

    return (
        <div style={{ padding: '24px 40px', display: 'flex', flexDirection: 'column', gap: '32px' }}>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#1f2937', paddingBottom: '16px', borderBottom: '1px solid #f3f4f6' }}>Pay with Wallet</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <p style={{ fontSize: '0.875rem', fontWeight: 500, color: '#4b5563', margin: 0 }}>Select a Wallet</p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {wallets.map((wallet) => {
                        const isSelected = selectedWallet === wallet;
                        return (
                            <div key={wallet} style={{
                                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                                padding: '16px', border: isSelected ? '2px solid #3b82f6' : '1px solid #e5e7eb',
                                borderRadius: '12px', cursor: 'pointer', transition: 'all 200ms',
                                boxShadow: isSelected ? '0 0 0 2px #bfdbfe' : '0 1px 2px rgba(0,0,0,0.05)',
                                backgroundColor: isSelected ? '#eff6ff' : '#fff',
                            }} onClick={() => setSelectedWallet(wallet)}>
                                <label style={{ fontSize: '1rem', fontWeight: 500, color: '#1f2937', cursor: 'pointer' }}>{wallet}</label>
                                <input type="radio" name="wallet" checked={isSelected} onChange={() => setSelectedWallet(wallet)} style={{ width: '20px', height: '20px', accentColor: '#2563EB', cursor: 'pointer' }} readOnly />
                            </div>
                        );
                    })}
                </div>
            </div>

            <button className={isWalletSelected ? 'pay-button' : ''} style={btnStyle} onClick={() => isWalletSelected && onPay(amount)} disabled={!isWalletSelected} aria-label="Proceed to Wallet">
                PAY WITH {selectedWallet.toUpperCase() || 'WALLET'}
            </button>

            <div style={{ display: 'flex', alignItems: 'center', fontSize: '0.75rem', color: '#6b7280', paddingTop: '24px', borderTop: '1px solid #f3f4f6', justifyContent: 'center' }}>
                <Wallet style={{ width: '16px', height: '16px', marginRight: '8px', color: '#6b7280' }} />
                <p style={{ margin: 0 }}>Login or use OTP to authorize the payment via your chosen wallet.</p>
            </div>
        </div>
    );
};

const UPIForm = ({ amount, onPay }) => {
    const [upiVpa, setUpiVpa] = useState('');
    const [qrMode, setQrMode] = useState(false);
    const isVpaValid = upiVpa && upiVpa.includes('@');
    const btnStyle = {
        width: '100%', padding: '16px', color: 'white', fontWeight: 800, fontSize: '1.125rem',
        borderRadius: '12px', border: 'none', cursor: isVpaValid ? 'pointer' : 'not-allowed',
        transition: 'all 300ms', backgroundColor: isVpaValid ? '#2563eb' : '#9ca3af',
        background: isVpaValid ? 'linear-gradient(to right, #2563eb, #1d4ed8)' : '#9ca3af', boxShadow: isVpaValid ? '0 10px 15px -3px rgba(59, 130, 246, 0.4)' : 'none',
    };

    return (
        <div style={{ padding: '24px 40px', display: 'flex', flexDirection: 'column', gap: '32px' }}>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#1f2937', paddingBottom: '16px', borderBottom: '1px solid #f3f4f6' }}>Pay with UPI</h2>
            <div style={{ display: 'flex', backgroundColor: '#f3f4f6', borderRadius: '12px', padding: '4px', fontSize: '0.875rem', fontWeight: 500, boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.05)' }}>
                <button className={`vpa-mode-btn ${!qrMode ? 'vpa-mode-btn-active' : ''}`} style={{ width: '50%', padding: '12px', borderRadius: '10px', transition: 'all 200ms', border: 'none', backgroundColor: 'transparent', cursor: 'pointer', fontWeight: 600, color: '#4b5563' }} onClick={() => setQrMode(false)}>UPI VPA</button>
                <button className={`qr-mode-btn ${qrMode ? 'qr-mode-btn-active' : ''}`} style={{ width: '50%', padding: '12px', borderRadius: '10px', transition: 'all 200ms', border: 'none', backgroundColor: 'transparent', cursor: 'pointer', fontWeight: 600, color: '#4b5563' }} onClick={() => setQrMode(true)}>Scan QR</button>
            </div>

            {!qrMode && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', paddingTop: '8px' }}>
                    <div>
                        <label htmlFor="upiVpa" style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, color: '#4b5563', marginBottom: '8px' }}>Enter UPI ID (VPA)</label>
                        <input type="text" id="upiVpa" value={upiVpa} onChange={(e) => setUpiVpa(e.target.value)} className="input-style" style={InputStyle} placeholder="username@bankname" aria-label="UPI VPA Input" />
                    </div>
                    <button className={isVpaValid ? 'pay-button' : ''} style={btnStyle} onClick={() => isVpaValid && onPay(amount)} disabled={!isVpaValid} aria-label="Send Payment Request">SEND PAYMENT REQUEST</button>
                </div>
            )}

            {qrMode && (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '20px', padding: '40px', border: '4px dashed #e5e7eb', borderRadius: '24px', backgroundColor: '#f9fafb' }}>
                    <QrCode style={{ width: '64px', height: '64px', color: '#9ca3af' }} />
                    <div style={{ width: '192px', height: '192px', backgroundColor: 'white', border: '8px solid #f3f4f6', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
                        <span style={{ fontSize: '0.875rem', color: '#6b7280', fontFamily: 'monospace' }}>SCAN ME</span>
                    </div>
                    <p style={{ fontSize: '0.875rem', fontWeight: 500, color: '#374151', textAlign: 'center', margin: 0 }}>Open any UPI app and scan this QR code to instantly pay <b>₹{amount}</b>.</p>
                    <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>Auto-refresh in 5:00</div>
                </div>
            )}

            <div style={{ display: 'flex', alignItems: 'center', fontSize: '0.75rem', color: '#6b7280', paddingTop: '24px', borderTop: '1px solid #f3f4f6', justifyContent: 'center' }}>
                <Zap style={{ width: '16px', height: '16px', marginRight: '8px', color: '#6b7280' }} />
                <p style={{ margin: 0 }}>Securely push funds from your bank account via UPI.</p>
            </div>
        </div>
    );
};

// ----------------- Helper to collect visible form inputs -----------------
const collectFormInput = (activeMethod) => {
    const getVal = (id) => {
        const el = document.getElementById(id);
        return el ? el.value : null;
    };

    if (activeMethod === 'card') {
        return {
            method: 'card',
            cardNumber: getVal('cardNumber'),
            expiryDate: getVal('expiryDate'),
            cvv: getVal('cvv'),
            cardholderName: getVal('cardholderName'),
        };
    } else if (activeMethod === 'netbanking') {
        return {
            method: 'netbanking',
            bank: getVal('bankSelect'),
        };
    } else if (activeMethod === 'wallet') {
        const radios = document.getElementsByName('wallet');
        let selected = null;
        radios.forEach?.((r) => { if (r.checked) selected = r.value; });
        return { method: 'wallet', wallet: selected };
    } else if (activeMethod === 'upi') {
        return { method: 'upi', upiVpa: getVal('upiVpa') };
    }
    return { method: activeMethod };
};

// ----------------- Main App -----------------
const App = () => {
    const [activeMethod, setActiveMethod] = useState('card');
    const [amount, setAmount] = useState('100.00');

    const handleAmountChange = (e) => {
        const value = e.target.value;
        if (value === '' || /^\d+(\.\d{0,2})?$/.test(value)) setAmount(value);
    };

    // onPay: collects inputs, posts to backend, logs SQLi info to console
    const onPay = async (amountToPay) => {
        const parsedAmount = parseFloat(amountToPay);
        if (!amountToPay || parsedAmount <= 0 || Number.isNaN(parsedAmount)) {
            showMessageBox('Payment Error', 'Please enter a valid amount before proceeding.', '#dc2626', '#dc2626');
            console.log('Payment validation failed: invalid amount:', amountToPay);
            return;
        }

        // collect visible inputs
        const input = collectFormInput(activeMethod);

        const payload = {
            input,
            amount: parsedAmount,
            meta: {
                clientTs: Date.now(),
                modelUrl: MODEL_FILE_URL, // developer-specified uploaded model path
            },
        };

        // show loading modal
        showMessageBox('Processing', 'Contacting backend for validation and prediction. Please wait...', '#2563EB', '#2563EB');

        try {
            // IMPORTANT: use full backend URL so React dev server doesn't intercept
            const resp = await fetch('http://localhost:3000/predict', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ input: payload.input, meta: payload.meta }),
            });

            // close loading modal
            const modalBtn = document.getElementById('__devdaspay_close');
            if (modalBtn) modalBtn.click();

            if (resp.status === 400) {
                const body = await resp.json().catch(() => ({}));
                if (body && body.error && body.error.toLowerCase().includes('sql')) {
                    console.warn('Backend flagged possible SQL injection. Details:', body.suspicious || body);
                    showMessageBox('Blocked - Suspicious Input', 'Server detected suspicious input (possible SQL injection). Check console for details.', '#dc2626', '#dc2626');
                    return;
                }
                console.warn('Request rejected by server:', body);
                showMessageBox('Request Rejected', body.error || 'Request rejected by server', '#dc2626', '#dc2626');
                return;
            }

            // success -> parse result
            const json = await resp.json().catch(() => null);
            if (json && json.ok && json.result) {
                console.log('Backend prediction result:', json.result);
                showMessageBox('Payment Initiated', `Prediction: ${JSON.stringify(json.result.predictions || json.result)}`, '#10b981', '#10b981');
            } else if (json) {
                console.log('Backend response:', json);
                showMessageBox('Success', 'Request processed successfully.', '#10b981', '#10b981');
            } else {
                showMessageBox('Success', 'Request processed successfully.', '#10b981', '#10b981');
            }
        } catch (err) {
            const modalBtn2 = document.getElementById('__devdaspay_close');
            if (modalBtn2) modalBtn2.click();
            console.error('Network or unexpected error when calling backend:', err);
            showMessageBox('Network Error', 'Failed to contact backend. Try again later.', '#dc2626', '#dc2626');
        }
    };

    const paymentMethods = [
        { id: 'card', icon: CreditCard, title: 'Credit/Debit Card', subtitle: 'Visa, Mastercard, Maestro, Rupay' },
        { id: 'netbanking', icon: Banknote, title: 'Netbanking', subtitle: 'Pay with Internet Banking Account' },
        { id: 'wallet', icon: Wallet, title: 'Wallet', subtitle: 'Pay using a Wallet' },
        { id: 'upi', icon: Zap, title: 'UPI', subtitle: 'Pay using BHIM, Tez and other UPI apps' },
    ];

    const getRightPanelContent = () => {
        switch (activeMethod) {
            case 'card': return <CardPaymentForm amount={amount} onPay={onPay} />;
            case 'netbanking': return <NetbankingForm amount={amount} onPay={onPay} />;
            case 'wallet': return <WalletForm amount={amount} onPay={onPay} />;
            case 'upi': return <UPIForm amount={amount} onPay={onPay} />;
            default: return null;
        }
    };

    return (
        <>
            <GlobalStyles />
            <div className="animated-bg" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '1rem 2rem' }}>
                <div className="shadow-main" style={{ width: '100%', maxWidth: '960px', backgroundColor: 'white', borderRadius: '24px', overflow: 'hidden', transition: 'all 300ms' }}>
                    <div style={{ backgroundColor: 'white', padding: '24px 32px', borderBottom: '2px solid #f3f4f6' }}>
                        <p style={{ color: '#6b7280', fontSize: '0.875rem', fontWeight: 500, marginBottom: '4px' }}>Amount payable is</p>
                        <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                            <span style={{ fontSize: '2.25rem', fontWeight: 800, color: '#111827', letterSpacing: '-0.025em', marginRight: '4px' }}>₹</span>
                            <input type="text" value={amount} onChange={handleAmountChange} style={{ fontSize: '2.25rem', fontWeight: 800, color: '#111827', letterSpacing: '-0.025em', border: 'none', borderBottom: '4px solid #2563EB', outline: 'none', width: '160px', backgroundColor: 'transparent', padding: '0 0 4px 0' }} placeholder="0.00" aria-label="Amount Payable" />
                        </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)' }}>
                        <div style={{ gridColumn: 'span 1', borderRight: '1px solid #f3f4f6', backgroundColor: '#f9fafb' }}>
                            <h2 style={{ fontSize: '1rem', fontWeight: 600, color: '#374151', padding: '24px 32px', borderBottom: '1px solid #f3f4f6' }}>Select a payment method</h2>
                            <nav style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                {paymentMethods.map((method) => (
                                    <PaymentMethod key={method.id} icon={method.icon} title={method.title} subtitle={method.subtitle} isActive={activeMethod === method.id} onClick={() => setActiveMethod(method.id)} />
                                ))}
                            </nav>
                        </div>

                        <div style={{ gridColumn: 'span 2', backgroundColor: 'white' }}>
                            {getRightPanelContent()}
                        </div>
                    </div>
                </div>

                <div style={{ marginTop: '40px' }}><DevDasPayLogo /></div>

                <div className="shadow-main" style={{ width: '100%', maxWidth: '960px', backgroundColor: 'white', marginTop: '48px', padding: '24px', borderTop: '8px solid rgba(37, 99, 235, 0.1)', borderRadius: '12px', fontSize: '0.75rem', color: '#6b7280' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '32px' }}>
                            <div style={{ display: 'flex', alignItems: 'center' }}>
                                <Lock style={{ width: '16px', height: '16px', marginRight: '8px', color: '#3b82f6' }} />
                                <span style={{ fontWeight: 800, color: '#374151' }}>PCI DSS COMPLIANT</span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center' }}>
                                <Globe style={{ width: '16px', height: '16px', marginRight: '8px', color: '#3b82f6' }} />
                                <span style={{ fontWeight: 600 }}>Secure Digital Payments Acceptance</span>
                            </div>
                        </div>
                        <p style={{ textAlign: 'center', margin: 0 }}>
                            <a href="#" style={{ color: '#2563EB', fontWeight: 700, textDecoration: 'underline' }}>Read our security policy</a> and know more about DevDasPay.
                        </p>
                    </div>
                </div>
            </div>
        </>
    );
};

export default App;
