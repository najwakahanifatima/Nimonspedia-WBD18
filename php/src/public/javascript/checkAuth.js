function checkAuth(options) {
    options = options || {};
    
    var requireAuth = options.requireAuth !== undefined ? options.requireAuth : true;
    var allowedRoles = options.allowedRoles || [];
    var redirectIfNotAuth = options.redirectIfNotAuth || '/public/html/guest.html';
    var redirectIfAuth = options.redirectIfAuth || null;
    var onSuccess = options.onSuccess || null;
    var showLoading = options.showLoading !== undefined ? options.showLoading : true;
    
    if (showLoading) {
        document.body.style.opacity = '0';
    }
    
    var xhr = new XMLHttpRequest();
    xhr.open('GET', '/app/controller/checkAuth.php', true);
    xhr.withCredentials = true;
    
    xhr.onload = function() {
        if (xhr.status === 200) {
            try {
                console.log('Auth response:', xhr.responseText);
                var response = JSON.parse(xhr.responseText);
                // Requires auth but not authenticated
                if (requireAuth && !response.authenticated) {
                    window.location.href = redirectIfNotAuth;
                    return;
                }
                
                // Does not require auth but is authenticated
                if (!requireAuth && response.authenticated && redirectIfAuth) {
                    
                    if (redirectIfAuth === 'auto') {
                        var url = response.user.role === 'SELLER' 
                            ? '/public/html/seller.html' 
                            : '/public/html/buyer.html';
                        window.location.href = url;
                    } else {
                        window.location.href = redirectIfAuth;
                    }
                    return;
                }
                
                // Require auth and is authenticated => check roles
                if (response.authenticated && allowedRoles.length > 0) {
                    var hasAllowedRole = false;
                    for (var i = 0; i < allowedRoles.length; i++) {
                        if (response.user.role === allowedRoles[i]) {
                            hasAllowedRole = true;
                            break;
                        }
                    }
                    
                    if (!hasAllowedRole) {
                        window.location.href = redirectIfNotAuth;
                        return;
                    }

                    
                }

                if (showLoading) {
                    document.body.style.opacity = '1';
                }
                
                if (onSuccess) {
                    onSuccess(response);
                }
                
            } catch (e) {
                console.error('Error parsing auth response:', e);
                if (requireAuth) {
                    window.location.href = redirectIfNotAuth;
                }
            }
        } else {
            console.error('Auth check failed with status:', xhr.status);
            if (requireAuth) {
                window.location.href = redirectIfNotAuth;
            }
        }
    };
    
    xhr.onerror = function() {
        console.error('Network error while checking authentication');
        if (requireAuth) {
            window.location.href = redirectIfNotAuth;
        } else if (showLoading) {
            document.body.style.opacity = '1';
        }
    };
    
    xhr.send();
}