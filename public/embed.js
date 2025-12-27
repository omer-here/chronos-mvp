(function () {
    const script = document.currentScript;
    const businessId = script.getAttribute('data-business-id');
    const baseUrl = new URL(script.src).origin;

    if (!businessId) {
        console.error('Chronos AI: Missing data-business-id attribute on script tag.');
        return;
    }

    // Create Container
    const container = document.createElement('div');
    container.id = 'chronos-widget-container';
    container.style.position = 'fixed';
    container.style.bottom = '20px';
    container.style.right = '20px';
    container.style.zIndex = '9999';
    container.style.width = '350px';
    container.style.height = '600px';
    container.style.maxHeight = 'calc(100vh - 40px)';
    container.style.boxShadow = '0 10px 25px rgba(0,0,0,0.1)';
    container.style.borderRadius = '16px';
    container.style.overflow = 'hidden';
    container.style.transition = 'all 0.3s ease';
    container.style.transform = 'translateY(110%)'; // Hidden initially
    container.style.opacity = '0';

    // Mobile Styles
    if (window.innerWidth < 480) {
        container.style.width = '100%';
        container.style.height = '100%';
        container.style.bottom = '0';
        container.style.right = '0';
        container.style.borderRadius = '0';
    }

    // Create Iframe
    const iframe = document.createElement('iframe');
    iframe.src = `${baseUrl}/chat/${businessId}`;
    iframe.style.width = '100%';
    iframe.style.height = '100%';
    iframe.style.border = 'none';
    iframe.allow = 'clipboard-write';

    container.appendChild(iframe);
    document.body.appendChild(container);

    // Toggle Button
    const button = document.createElement('button');
    button.innerHTML = `
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
      </svg>
  `;
    button.style.position = 'fixed';
    button.style.bottom = '20px';
    button.style.right = '20px';
    button.style.width = '60px';
    button.style.height = '60px';
    button.style.backgroundColor = '#0f172a'; // Slate-900
    button.style.borderRadius = '50%';
    button.style.border = 'none';
    button.style.cursor = 'pointer';
    button.style.boxShadow = '0 4px 12px rgba(0,0,0,0.15)';
    button.style.zIndex = '10000';
    button.style.display = 'flex';
    button.style.alignItems = 'center';
    button.style.justifyContent = 'center';
    button.style.transition = 'transform 0.2s';

    document.body.appendChild(button);

    let isOpen = false;

    button.addEventListener('click', () => {
        isOpen = !isOpen;
        if (isOpen) {
            container.style.transform = 'translateY(0)';
            container.style.opacity = '1';
            button.style.transform = 'rotate(90deg) scale(0.8)';
            // Move button out of the way on desktop, or hide on mobile
            if (window.innerWidth > 480) {
                button.style.bottom = '630px';
            } else {
                button.style.display = 'none';
            }
        } else {
            container.style.transform = 'translateY(110%)';
            container.style.opacity = '0';
            button.style.transform = 'rotate(0) scale(1)';
        }
    });

})();
