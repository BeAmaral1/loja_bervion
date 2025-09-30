/**
 * Contact Form Handler
 * Handles form validation, submission, and localStorage storage
 */

document.addEventListener('DOMContentLoaded', function() {
    const contactForm = document.getElementById('contactForm');
    const submitBtn = document.getElementById('submitBtn');
    
    // Phone formatting
    const phoneInput = document.getElementById('phone');
    
    // Format phone number as user types
    phoneInput.addEventListener('input', function(e) {
        let value = e.target.value.replace(/\D/g, '');
        
        if (value.length >= 11) {
            value = value.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
        } else if (value.length >= 7) {
            value = value.replace(/(\d{2})(\d{4})(\d{0,4})/, '($1) $2-$3');
        } else if (value.length >= 3) {
            value = value.replace(/(\d{2})(\d{0,5})/, '($1) $2');
        }
        
        e.target.value = value;
    });
    
    // Form validation
    function validateForm() {
        let isValid = true;
        const formData = {};
        
        // Get form elements
        const name = document.getElementById('name');
        const email = document.getElementById('email');
        const phone = document.getElementById('phone');
        const subject = document.getElementById('subject');
        const message = document.getElementById('message');
        
        // Reset validation states
        [name, email, phone, subject, message].forEach(field => {
            field.classList.remove('is-valid', 'is-invalid');
        });
        
        // Validate name
        if (!name.value.trim() || name.value.trim().length < 2) {
            name.classList.add('is-invalid');
            isValid = false;
        } else {
            name.classList.add('is-valid');
            formData.name = name.value.trim();
        }
        
        // Validate email
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!email.value.trim() || !emailRegex.test(email.value.trim())) {
            email.classList.add('is-invalid');
            isValid = false;
        } else {
            email.classList.add('is-valid');
            formData.email = email.value.trim();
        }
        
        // Validate phone (optional but if provided, must be valid)
        const phoneRegex = /^\(\d{2}\)\s\d{4,5}-\d{4}$/;
        if (phone.value.trim() && !phoneRegex.test(phone.value.trim())) {
            phone.classList.add('is-invalid');
            isValid = false;
        } else if (phone.value.trim()) {
            phone.classList.add('is-valid');
            formData.phone = phone.value.trim();
        }
        
        // Validate subject
        if (!subject.value) {
            subject.classList.add('is-invalid');
            isValid = false;
        } else {
            subject.classList.add('is-valid');
            formData.subject = subject.value;
        }
        
        // Validate message
        if (!message.value.trim() || message.value.trim().length < 10) {
            message.classList.add('is-invalid');
            isValid = false;
        } else {
            message.classList.add('is-valid');
            formData.message = message.value.trim();
        }
        
        return { isValid, formData };
    }
    
    // Save message to localStorage inbox
    function saveToInbox(messageData) {
        try {
            // Get existing inbox or create new one
            let inbox = JSON.parse(localStorage.getItem('inbox')) || [];
            
            // Create message object
            const message = {
                id: generateMessageId(),
                ...messageData,
                timestamp: new Date().toISOString(),
                date: new Date().toLocaleDateString('pt-BR'),
                time: new Date().toLocaleTimeString('pt-BR'),
                status: 'unread'
            };
            
            // Add to inbox
            inbox.unshift(message); // Add to beginning of array
            
            // Save back to localStorage
            localStorage.setItem('inbox', JSON.stringify(inbox));
            
            return message;
        } catch (error) {
            console.error('Error saving message to inbox:', error);
            throw error;
        }
    }
    
    // Generate unique message ID
    function generateMessageId() {
        return 'MSG' + Date.now() + Math.random().toString(36).substr(2, 5).toUpperCase();
    }
    
    // Show success message
    function showSuccessMessage(messageId) {
        // Create success alert
        const successAlert = document.createElement('div');
        successAlert.className = 'alert alert-success alert-dismissible fade show mt-3';
        successAlert.innerHTML = `
            <div class="d-flex align-items-center">
                <i class="bi bi-check-circle-fill me-2"></i>
                <div>
                    <strong>Mensagem enviada com sucesso!</strong><br>
                    <small>Protocolo: ${messageId} | Responderemos em até 24 horas.</small>
                </div>
            </div>
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        `;
        
        // Insert after form
        contactForm.parentNode.insertBefore(successAlert, contactForm.nextSibling);
        
        // Auto-dismiss after 5 seconds
        setTimeout(() => {
            if (successAlert.parentNode) {
                successAlert.remove();
            }
        }, 5000);
    }
    
    // Show error message
    function showErrorMessage(error) {
        const errorAlert = document.createElement('div');
        errorAlert.className = 'alert alert-danger alert-dismissible fade show mt-3';
        errorAlert.innerHTML = `
            <div class="d-flex align-items-center">
                <i class="bi bi-exclamation-triangle-fill me-2"></i>
                <div>
                    <strong>Erro ao enviar mensagem!</strong><br>
                    <small>${error}</small>
                </div>
            </div>
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        `;
        
        contactForm.parentNode.insertBefore(errorAlert, contactForm.nextSibling);
        
        setTimeout(() => {
            if (errorAlert.parentNode) {
                errorAlert.remove();
            }
        }, 5000);
    }
    
    // Handle form submission
    contactForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        // Remove any existing alerts
        const existingAlerts = document.querySelectorAll('.alert');
        existingAlerts.forEach(alert => alert.remove());
        
        // Validate form
        const validation = validateForm();
        
        if (!validation.isValid) {
            // Scroll to first invalid field
            const firstInvalid = document.querySelector('.is-invalid');
            if (firstInvalid) {
                firstInvalid.scrollIntoView({ behavior: 'smooth', block: 'center' });
                firstInvalid.focus();
            }
            return;
        }
        
        // Show loading state
        const originalBtnText = submitBtn.innerHTML;
        submitBtn.innerHTML = '<i class="bi bi-hourglass-split me-2"></i>Enviando...';
        submitBtn.disabled = true;
        
        try {
            // Save to inbox
            const savedMessage = saveToInbox(validation.formData);
            
            // Show success message
            showSuccessMessage(savedMessage.id);
            
            // Reset form
            contactForm.reset();
            
            // Remove validation classes
            const formControls = contactForm.querySelectorAll('.form-control, .form-select');
            formControls.forEach(control => {
                control.classList.remove('is-valid', 'is-invalid');
            });
            
            // Scroll to success message
            setTimeout(() => {
                const successAlert = document.querySelector('.alert-success');
                if (successAlert) {
                    successAlert.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }
            }, 100);
            
        } catch (error) {
            console.error('Error submitting form:', error);
            showErrorMessage('Tente novamente em alguns instantes.');
        } finally {
            // Restore button
            setTimeout(() => {
                submitBtn.innerHTML = originalBtnText;
                submitBtn.disabled = false;
            }, 1000);
        }
    });
    
    // Real-time validation on blur
    const formFields = ['name', 'email', 'phone', 'subject', 'message'];
    formFields.forEach(fieldId => {
        const field = document.getElementById(fieldId);
        field.addEventListener('blur', function() {
            validateForm();
        });
    });
    
    // Character counter for message
    const messageField = document.getElementById('message');
    const messageContainer = messageField.parentNode;
    
    // Create character counter
    const charCounter = document.createElement('small');
    charCounter.className = 'text-muted';
    charCounter.id = 'messageCounter';
    messageContainer.appendChild(charCounter);
    
    function updateCharCounter() {
        const length = messageField.value.length;
        const minLength = 10;
        const maxLength = 1000;
        
        charCounter.textContent = `${length}/${maxLength} caracteres`;
        
        if (length < minLength) {
            charCounter.className = 'text-danger';
            charCounter.textContent += ` (mínimo ${minLength})`;
        } else if (length > maxLength * 0.9) {
            charCounter.className = 'text-warning';
        } else {
            charCounter.className = 'text-muted';
        }
        
        // Prevent exceeding max length
        if (length > maxLength) {
            messageField.value = messageField.value.substring(0, maxLength);
            updateCharCounter();
        }
    }
    
    messageField.addEventListener('input', updateCharCounter);
    updateCharCounter(); // Initialize counter
    
    // Initialize inbox if it doesn't exist
    if (!localStorage.getItem('inbox')) {
        localStorage.setItem('inbox', JSON.stringify([]));
    }
    
    console.log('Contact form initialized successfully');
});

// Utility function to get inbox messages (for admin/debugging)
function getInboxMessages() {
    try {
        return JSON.parse(localStorage.getItem('inbox')) || [];
    } catch (error) {
        console.error('Error reading inbox:', error);
        return [];
    }
}

// Utility function to clear inbox (for admin/debugging)
function clearInbox() {
    localStorage.removeItem('inbox');
    console.log('Inbox cleared');
}
