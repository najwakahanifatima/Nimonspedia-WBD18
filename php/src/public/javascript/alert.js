function showCustomAlert(type, message) {
    let oldAlert = document.querySelector('.custom-alert');
    if (oldAlert) oldAlert.remove();

    let iconSrc = type === 'success' ? '/public/img/check-mark.svg' : '/public/img/cross.svg';

    let alertDiv = document.createElement('div');
    alertDiv.className = 'custom-alert ' + (type === 'success' ? 'custom-alert-success' : 'custom-alert-danger');
    alertDiv.innerHTML = `
        <img class="custom-alert-icon" src="${iconSrc}" alt="${type}" />
        <span class="custom-alert-message">${message}</span>
        <button class="custom-alert-close" onclick="this.parentElement.remove()">×</button>
    `;
    document.body.appendChild(alertDiv);

    setTimeout(() => { alertDiv.remove(); }, 5000);
}