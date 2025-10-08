class LoginForm {
    constructor() {
        this.form = document.getElementById('loginForm');
        this.emailInput = document.getElementById('email');
        this.passwordInput = document.getElementById('password');
        this.emailError = document.getElementById('emailError');
        this.passwordError = document.getElementById('passwordError');
        this.loginBtn = document.getElementById('loginBtn');
        this.csrfTokenInput = document.getElementById('csrfToken');
        
        this.init();
    }
    
    init() {
        this.fetchCsrfToken();
        this.form.addEventListener('submit', this.handleSubmit.bind(this));
        this.setupInputValidation();
    }
    
    async fetchCsrfToken() {
        try {
            const response = await fetch('/api/auth/csrf-token', {
                credentials: 'include'
            });
            const data = await response.json();
            this.csrfTokenInput.value = data.csrfToken;
        } catch (error) {
            console.error('Error fetching CSRF token:', error);
        }
    }
    
    setupInputValidation() {
        this.emailInput.addEventListener('input', () => this.validateEmail());
        this.passwordInput.addEventListener('input', () => this.validatePassword());
    }
    
    validateEmail() {
        const email = this.emailInput.value.trim();
        const emailRegex = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/;
        
        if (!email) {
            this.showError(this.emailError, 'Email is required');
            return false;
        }
        
        if (!emailRegex.test(email)) {
            this.showError(this.emailError, 'Please enter a valid email');
            return false;
        }
        
        this.hideError(this.emailError);
        return true;
    }
    
    validatePassword() {
        const password = this.passwordInput.value;
        
        if (!password) {
            this.showError(this.passwordError, 'Password is required');
            return false;
        }
        
        this.hideError(this.passwordError);
        return true;
    }
    
    showError(element, message) {
        element.textContent = message;
        element.style.display = 'block';
    }
    
    hideError(element) {
        element.textContent = '';
        element.style.display = 'none';
    }
    
    async handleSubmit(e) {
        e.preventDefault();
        
        const isEmailValid = this.validateEmail();
        const isPasswordValid = this.validatePassword();
        
        if (!isEmailValid || !isPasswordValid) {
            return;
        }
        
        this.setLoading(true);
        
        try {
            const formData = {
                email: this.emailInput.value.trim(),
                password: this.passwordInput.value,
                _csrf: this.csrfTokenInput.value
            };
            
            const response = await fetch('/api/auth/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                credentials: 'include',
                body: JSON.stringify(formData)
            });
            
            const data = await response.json();
            
            if (data.success) {
                window.location.href = '/dashboard';
            } else {
                this.showError(this.passwordError, data.message || 'Login failed');
            }
        } catch (error) {
            console.error('Login error:', error);
            this.showError(this.passwordError, 'An error occurred during login');
        } finally {
            this.setLoading(false);
        }
    }
    
    setLoading(loading) {
        this.loginBtn.disabled = loading;
        this.loginBtn.textContent = loading ? 'Logging in...' : 'Login';
    }
}

// Initialize the login form when the page loads
document.addEventListener('DOMContentLoaded', () => {
    new LoginForm();
});