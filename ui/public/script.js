document.addEventListener('DOMContentLoaded', () => {
    const btnLoadSample    = document.getElementById('btnLoadSample');
    const btnCopyPrompt    = document.getElementById('btnCopyPrompt');
    const btnFormatJson    = document.getElementById('btnFormatJson');
    const btnCreateVideo   = document.getElementById('btnCreateVideo');
    const btnToggleDetails = document.getElementById('btnToggleDetails');
    const btnDownloadVideo = document.getElementById('btnDownloadVideo');
    const scriptJsonArea   = document.getElementById('scriptJson');
    const progressBar      = document.getElementById('progressBar');
    const progressStatus   = document.getElementById('progressStatus');
    const progressMessage  = document.getElementById('progressMessage');
    const progressPercentage = document.getElementById('progressPercentage');
    const techDetailsContent = document.getElementById('techDetailsContent');
    const detailsIcon      = document.getElementById('detailsIcon');
    const logOutput        = document.getElementById('logOutput');
    const videoPreviewCard = document.getElementById('videoPreviewCard');
    const videoPlayer      = document.getElementById('videoPlayer');
    const jsonValidIndicator = document.getElementById('jsonValidIndicator');
    const jsonErrorMsg     = document.getElementById('jsonError');

    // ── JSON Validator real-time ─────────────────────────────────────────────
    let validateTimer = null;

    function validateJson(value) {
        if (!value.trim()) {
            jsonValidIndicator.innerHTML = '';
            jsonValidIndicator.className = 'json-indicator';
            jsonErrorMsg.style.display = 'none';
            return null;
        }
        try {
            const parsed = JSON.parse(value);
            // Kiểm tra cấu trúc
            const errors = [];
            if (!parsed.version)              errors.push('Thiếu trường "version"');
            if (!parsed.scenes)               errors.push('Thiếu trường "scenes"');
            else if (!Array.isArray(parsed.scenes)) errors.push('"scenes" phải là mảng');
            else if (parsed.scenes.length === 0)    errors.push('"scenes" không được rỗng');
            else {
                parsed.scenes.forEach((s, i) => {
                    if (!s.id)           errors.push(`scenes[${i}]: thiếu "id"`);
                    if (!s.templateData) errors.push(`scenes[${i}]: thiếu "templateData"`);
                    else if (!s.templateData.template) errors.push(`scenes[${i}].templateData: thiếu "template"`);
                });
            }

            if (errors.length > 0) {
                jsonValidIndicator.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> Cấu trúc lỗi';
                jsonValidIndicator.className = 'json-indicator warn';
                jsonErrorMsg.textContent = errors.join(' · ');
                jsonErrorMsg.style.display = 'block';
                return null;
            }

            jsonValidIndicator.innerHTML = '<i class="fa-solid fa-circle-check"></i> JSON hợp lệ · ' + parsed.scenes.length + ' scenes';
            jsonValidIndicator.className = 'json-indicator ok';
            jsonErrorMsg.style.display = 'none';
            return parsed;
        } catch (e) {
            jsonValidIndicator.innerHTML = '<i class="fa-solid fa-circle-xmark"></i> JSON không hợp lệ';
            jsonValidIndicator.className = 'json-indicator error';
            jsonErrorMsg.textContent = e.message;
            jsonErrorMsg.style.display = 'block';
            return null;
        }
    }

    scriptJsonArea.addEventListener('input', () => {
        clearTimeout(validateTimer);
        validateTimer = setTimeout(() => validateJson(scriptJsonArea.value), 400);
    });

    // ── Nạp mẫu ─────────────────────────────────────────────────────────────
    btnLoadSample.addEventListener('click', async () => {
        try {
            const r = await fetch('/sample-script.json');
            const data = await r.json();
            scriptJsonArea.value = JSON.stringify(data, null, 2);
            validateJson(scriptJsonArea.value);
        } catch (e) {
            alert('Không thể tải file mẫu.');
        }
    });

    // ── Copy prompt Gemini ───────────────────────────────────────────────────
    btnCopyPrompt.addEventListener('click', async () => {
        try {
            const r = await fetch('/gemini-prompt.txt');
            const text = await r.text();
            await navigator.clipboard.writeText(text);
            const orig = btnCopyPrompt.innerHTML;
            btnCopyPrompt.innerHTML = '<i class="fa-solid fa-check"></i> Đã copy!';
            setTimeout(() => { btnCopyPrompt.innerHTML = orig; }, 2000);
        } catch (e) {
            alert('Lỗi khi copy prompt.');
        }
    });

    // ── Format JSON ──────────────────────────────────────────────────────────
    btnFormatJson.addEventListener('click', () => {
        try {
            if (!scriptJsonArea.value.trim()) return;
            scriptJsonArea.value = JSON.stringify(JSON.parse(scriptJsonArea.value), null, 2);
            validateJson(scriptJsonArea.value);
        } catch (_) {
            alert('JSON không hợp lệ!');
        }
    });

    // ── Toggle chi tiết kỹ thuật ─────────────────────────────────────────────
    btnToggleDetails.addEventListener('click', () => {
        const hidden = techDetailsContent.style.display === 'none';
        techDetailsContent.style.display = hidden ? 'block' : 'none';
        detailsIcon.style.transform = hidden ? 'rotate(90deg)' : 'rotate(0deg)';
    });

    // ── Tạo video (SSE) ──────────────────────────────────────────────────────
    let isRunning = false;
    let currentFileName = null;

    btnCreateVideo.addEventListener('click', async () => {
        if (isRunning) return;

        const parsed = validateJson(scriptJsonArea.value);
        if (!parsed) {
            // Hiển thị chi tiết lỗi nếu chưa mở
            techDetailsContent.style.display = 'block';
            detailsIcon.style.transform = 'rotate(90deg)';
            alert('Script JSON không hợp lệ hoặc thiếu cấu trúc! Kiểm tra thông báo lỗi bên dưới ô nhập.');
            return;
        }

        isRunning = true;
        currentFileName = null;
        btnCreateVideo.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Đang tạo...';
        btnCreateVideo.disabled = true;

        // Reset UI
        progressBar.style.backgroundColor = '';
        progressBar.style.width = '0%';
        progressPercentage.innerText = '0%';
        progressStatus.innerText = 'Đang xử lý...';
        progressMessage.innerText = 'Vui lòng không đóng trình duyệt.';
        progressBar.classList.add('active');
        logOutput.innerText = '';
        videoPreviewCard.style.display = 'none';
        videoPlayer.src = '';

        // Mở tech details tự động
        techDetailsContent.style.display = 'block';
        detailsIcon.style.transform = 'rotate(90deg)';

        const channelName = document.getElementById('channelName').value;
        const quality     = document.getElementById('renderQuality').value;

        try {
            const response = await fetch('/api/create-video', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ channelName, quality, script: parsed }),
            });

            if (!response.ok) {
                const errData = await response.json().catch(() => ({ error: 'Lỗi server không xác định' }));
                throw new Error(errData.error ?? `HTTP ${response.status}`);
            }

            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let buffer = '';

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                buffer += decoder.decode(value, { stream: true });

                const parts = buffer.split('\n\n');
                buffer = parts.pop() ?? '';

                for (const chunk of parts) {
                    const lines = chunk.split('\n');
                    let eventType = 'message', dataStr = '';
                    for (const line of lines) {
                        if (line.startsWith('event: ')) eventType = line.slice(7);
                        if (line.startsWith('data: '))  dataStr  = line.slice(6);
                    }
                    if (!dataStr) continue;

                    let payload;
                    try { payload = JSON.parse(dataStr); }
                    catch { continue; }

                    if (eventType === 'progress') {
                        progressBar.style.width = `${payload.pct}%`;
                        progressPercentage.innerText = `${payload.pct}%`;
                        progressMessage.innerText = payload.msg;
                        logOutput.innerText += `[${payload.pct}%] ${payload.msg}\n`;
                        logOutput.scrollTop = logOutput.scrollHeight;
                    }

                    if (eventType === 'done') {
                        progressBar.style.width = '100%';
                        progressPercentage.innerText = '100%';
                        progressStatus.innerText = '✅ Hoàn thành!';
                        progressMessage.innerText = payload.msg;
                        progressBar.classList.remove('active');
                        progressBar.style.backgroundColor = '#10b981';
                        logOutput.innerText += `\n✅ ${payload.msg}\n`;

                        if (payload.fileName) {
                            currentFileName = payload.fileName;
                            // Hiển thị video preview (dùng /api/stream/ để hỗ trợ tua)
                            videoPlayer.src = `/api/stream/${payload.fileName}`;
                            videoPreviewCard.style.display = 'block';
                            videoPreviewCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                        }
                    }

                    if (eventType === 'error') {
                        progressStatus.innerText = '❌ Lỗi';
                        progressMessage.innerText = payload.msg;
                        progressBar.style.backgroundColor = '#ef4444';
                        progressBar.classList.remove('active');
                        logOutput.innerText += `\n❌ LỖI: ${payload.msg}\n`;
                        logOutput.scrollTop = logOutput.scrollHeight;
                    }
                }
            }
        } catch (err) {
            progressStatus.innerText = '❌ Lỗi kết nối';
            progressMessage.innerText = String(err);
            progressBar.style.backgroundColor = '#ef4444';
            progressBar.classList.remove('active');
            logOutput.innerText += `\n❌ ${String(err)}\n`;
        } finally {
            isRunning = false;
            btnCreateVideo.innerHTML = '<i class="fa-solid fa-play"></i> Tạo video';
            btnCreateVideo.disabled = false;
        }
    });

    // ── Tải xuống video ─────────────────────────────────────────────────────
    btnDownloadVideo.addEventListener('click', () => {
        if (!currentFileName) return;
        const a = document.createElement('a');
        a.href = `/api/download/${currentFileName}`;
        a.download = currentFileName;
        a.click();
    });
});
