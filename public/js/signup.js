class SignupForm {
    constructor() {
        this.form = document.getElementById('signupForm');
        this.usernameInput = document.getElementById('username');
        this.emailInput = document.getElementById('email');
        this.passwordInput = document.getElementById('password');
        this.confirmPasswordInput = document.getElementById('confirmPassword');
        this.usernameError = document.getElementById('usernameError');
        this.emailError = document.getElementById('emailError');
        this.passwordError = document.getElementById('passwordError');
        this.confirmPasswordError = document.getElementById('confirmPasswordError');
        this.signupBtn = document.getElementById('signupBtn');
        this.csrfTokenInput = document.getElementById('csrfToken');
        
        this.requirements = {
            length: document.getElementById('lengthReq'),
            upper: document.getElementById('upperReq'),
            lower: document.getElementById('lowerReq'),
            number: document.getElementById('numberReq'),
            special: document.getElementById('specialReq')
        };
        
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
        this.usernameInput.addEventListener('input', () => {
            this.validateUsername();
            this.updateSignupButton();
        });
        
        this.emailInput.addEventListener('input', () => {
            this.validateEmail();
            this.updateSignupButton();
        });
        
        this.passwordInput.addEventListener('input', () => {
            this.validatePassword();
            this.validateConfirmPassword();
            this.updateSignupButton();
        });
        
        this.confirmPasswordInput.addEventListener('input', () => {
            this.validateConfirmPassword();
            this.updateSignupButton();
        });
    }
    
    validateUsername() {
        const username = this.usernameInput.value.trim();
        const usernameRegex = /^[a-zA-Z0-9_]+$/;
        
        if (!username) {
            this.showError(this.usernameError, 'Username is required');
            return false;
        }
        
        if (username.length < 3 || username.length > 30) {
            this.showError(this.usernameError, 'Username must be between 3 and 30 characters');
            return false;
        }
        
        if (!usernameRegex.test(username)) {
            this.showError(this.usernameError, 'Username can only contain letters, numbers, and underscores');
            return false;
        }
        
        this.hideError(this.usernameError);
        return true;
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
            this.updatePasswordRequirements(false, false, false, false, false);
            return false;
        }
        
        // Check password requirements
        const hasMinLength = password.length >= 8;
        const hasUpperCase = /[A-Z]/.test(password);
        const hasLowerCase = /[a-z]/.test(password);
        const hasNumbers = /\d/.test(password);
        const hasSpecialChar = /[@$!%*?&]/.test(password);
        
        this.updatePasswordRequirements(hasMinLength, hasUpperCase, hasLowerCase, hasNumbers, hasSpecialChar);
        
        if (!hasMinLength || !hasUpperCase || !hasLowerCase || !hasNumbers || !hasSpecialChar) {
            this.showError(this.passwordError, 'Password does not meet all requirements');
            return false;
        }
        
        this.hideError(this.passwordError);
        return true;
    }
    
    validateConfirmPassword() {
        const password = this.passwordInput.value;
        const confirmPassword = this.confirmPasswordInput.value;
        
        if (!confirmPassword) {
            this.showError(this.confirmPasswordError, 'Please confirm your password');
            return false;
        }
        
        if (password !== confirmPassword) {
            this.showError(this.confirmPasswordError, 'Passwords do not match');
            return false;
        }
        
        this.hideError(this.confirmPasswordError);
        return true;
    }
    
    updatePasswordRequirements(length, upper, lower, number, special) {
        this.updateRequirement(this.requirements.length, length);
        this.updateRequirement(this.requirements.upper, upper);
        this.updateRequirement(this.requirements.lower, lower);
        this.updateRequirement(this.requirements.number, number);
        this.updateRequirement(this.requirements.special, special);
    }
    
    updateRequirement(element, met) {
        if (met) {
            element.classList.remove('unmet');
            element.classList.add('met');
        } else {
            element.classList.remove('met');
            element.classList.add('unmet');
        }
    }
    
    showError(element, message) {
        element.textContent = message;
        element.style.display = 'block';
    }
    
    hideError(element) {
        element.textContent = '';
        element.style.display = 'none';
    }
    
    updateSignupButton() {
        const isFormValid = 
            this.validateUsername() && 
            this.validateEmail() && 
            this.validatePassword() && 
            this.validateConfirmPassword();
        
        this.signupBtn.disabled = !isFormValid;
    }
    
    async handleSubmit(e) {
        e.preventDefault();
        
        const isUsernameValid = this.validateUsername();
        const isEmailValid = this.validateEmail();
        const isPasswordValid = this.validatePassword();
        const isConfirmPasswordValid = this.validateConfirmPassword();
        
        if (!isUsernameValid || !isEmailValid || !isPasswordValid || !isConfirmPasswordValid) {
            return;
        }
        
        this.setLoading(true);
        
        try {
            const formData = {
                username: this.usernameInput.value.trim(),
                email: this.emailInput.value.trim(),
                password: this.passwordInput.value,
                _csrf: this.csrfTokenInput.value
            };
            
            const response = await fetch('/api/auth/signup', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                credentials: 'include',
                body: JSON.stringify(formData)
            });
            
            const data = await response.json();
            
            if (data.success) {
                this.showSuccess('Account created successfully! Redirecting to login...');
                setTimeout(() => {
                    window.location.href = '/login';
                }, 2000);
            } else {
                this.showError(this.emailError, data.message || 'Signup failed');
            }
        } catch (error) {
            console.error('Signup error:', error);
            this.showError(this.emailError, 'An error occurred during signup');
        } finally {
            this.setLoading(false);
        }
    }
    
    setLoading(loading) {
        this.signupBtn.disabled = loading;
        this.signupBtn.textContent = loading ? 'Creating Account...' : 'Sign Up';
    }
    
    showSuccess(message) {
        // Create a temporary success message
        const successDiv = document.createElement('div');
        successDiv.className = 'success';
        successDiv.textContent = message;
        successDiv.style.textAlign = 'center';
        successDiv.style.marginTop = '1rem';
        
        this.form.appendChild(successDiv);
        
        setTimeout(() => {
            successDiv.remove();
        }, 3000);
    }
}

// Initialize the signup form when the page loads
document.addEventListener('DOMContentLoaded', () => {
    new SignupForm();
});