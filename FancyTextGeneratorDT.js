class FancyTextGenerator {
    constructor(assignColor) {


        this.clientId = crypto.randomUUID();

        this.generatedImage = document.getElementById('logoloading');
        this.schoolGenerate = document.getElementById('schoolloading');
        this.progressIndicator = null;
        this.seed = Math.floor(Math.random() * 1000000000000000);
        this.tightness = 25;
        this.transparent = true;
        this.promptText = '';
        this.aiserver = 'https://proxy.skyouai.us';
        //this.aiserver = 'http://localhost:3001';
        this.prompt = '';
        this.style1 = '';
        this.style2 = '';
        this.initialPrompt = 'Generate a text logo in black on a plain white background for a volleyball team called ';
        this.assignColor = assignColor;
        this.lastGeneratedFile = '';

        this.svgString = '';
        this.strokeWidth = 0; // User-controlled stroke width (0 = no stroke)
        this.originalSvgString = ''; // Store original SVG without stroke


        this.drawUI();

    }





    drawUI() {
        // Create popup container
        const popup = document.createElement('div');
        popup.id = 'fancyTextPopup';
        popup.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.5);
        display: flex;
        justify-content: center;
        align-items: center;
        z-index: 11000;
    `;

        // Create popup content
        const popupContent = document.createElement('div');
        popupContent.id = 'fancyTextPopupContent';
        popupContent.style.cssText = `
        background: var(--background-color);
        padding: 30px;
        border-radius: 10px;
        box-shadow: 0 4px 20px var(--shadow-color);
        max-width: 1000px;
        width: 95%;
        max-height: 90vh;
        overflow: hidden;
        position: absolute;
        border: 1px solid var(--border-color);
        display: flex;
        flex-direction: column;
    `;

        // Create header
        const header = document.createElement('h2');
        header.textContent = 'Generate Graphic';
        header.style.cssText = `
        margin: 0 0 20px 0;
        color: var(--text-color);
        text-align: center;
        flex-shrink: 0;
        cursor: move;
        user-select: none;
        padding: 10px;
        margin: -10px -10px 10px -10px;
        border-radius: 10px 10px 0 0;
        background: var(--highlight-color);
    `;

        // Create two-column container
        const twoColumnContainer = document.createElement('div');
        twoColumnContainer.style.cssText = `
        display: flex;
        gap: 20px;
        flex: 1;
        overflow: hidden;
        min-height: 0;
    `;

        // Left column - Controls
        const leftColumn = document.createElement('div');
        leftColumn.style.cssText = `
        flex: 0 0 400px;
        display: flex;
        flex-direction: column;
        overflow-y: auto;
        padding-right: 10px;
    `;

        // Right column - Preview
        const rightColumn = document.createElement('div');
        rightColumn.style.cssText = `
        flex: 1;
        display: flex;
        flex-direction: column;
        min-width: 0;
        overflow-y: auto;
    `;

        // Create form
        const form = document.createElement('form');
        form.style.cssText = `
        display: flex;
        flex-direction: column;
        gap: 15px;
    `;

        // Text input field (multi-line textarea)
        const textInput = document.createElement('textarea');
        textInput.id = 'fancyTextInput';
        textInput.placeholder = 'Enter your prompt here...';
        textInput.rows = 4;
        textInput.style.cssText = `
        padding: 12px;
        border: 2px solid var(--border-color);
        border-radius: 5px;
        font-size: 16px;
        outline: none;
        transition: border-color 0.3s;
        background-color: var(--input-bg-color);
        color: var(--text-color);
        font-family: inherit;
        resize: vertical;
        min-height: 80px;
    `;
        textInput.addEventListener('focus', () => {
            textInput.style.borderColor = 'var(--button-emphasized-bg)';
        });
        textInput.addEventListener('blur', () => {
            textInput.style.borderColor = 'var(--border-color)';
        });

        // Enhance button container
        const enhanceContainer = document.createElement('div');
        enhanceContainer.style.cssText = `
        display: flex;
        justify-content: flex-end;
        margin-top: 5px;
    `;

        // Enhance button
        const enhanceBtn = document.createElement('button');
        enhanceBtn.type = 'button';
        enhanceBtn.id = 'fancyEnhanceBtn';
        enhanceBtn.textContent = 'Enhance';
        enhanceBtn.style.cssText = `
        padding: 8px 16px;
        background: var(--button-bg);
        color: var(--text-color);
        border: 1px solid var(--border-color);
        border-radius: 5px;
        font-size: 14px;
        cursor: pointer;
        transition: background 0.3s;
    `;
        enhanceBtn.addEventListener('mouseenter', () => {
            enhanceBtn.style.background = 'var(--button-hover-bg)';
        });
        enhanceBtn.addEventListener('mouseleave', () => {
            enhanceBtn.style.background = 'var(--button-bg)';
        });
        enhanceBtn.addEventListener('click', () => {
            const prompt = textInput.value.trim();
            if (prompt.length === 0) {
                alert('Please enter a prompt to enhance');
                return;
            }

            // Show loading state
            enhanceBtn.disabled = true;
            enhanceBtn.textContent = 'Enhancing...';
            enhanceBtn.style.opacity = '0.6';

            // Call the enhancement endpoint
            fetch(`${this.aiserver}/promptenhancer`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ prompt: prompt })
            })
                .then(response => response.json())
                .then(data => {
                    if (data.enhancedPrompt) {
                        textInput.value = data.enhancedPrompt;
                        // Trigger input event to ensure any listeners are notified
                        textInput.dispatchEvent(new Event('input', { bubbles: true }));
                    } else {
                        console.error('Unexpected response format:', data);
                        alert('Error: No enhanced prompt received from server');
                    }

                    // Reset button state
                    enhanceBtn.disabled = false;
                    enhanceBtn.textContent = 'Enhance';
                    enhanceBtn.style.opacity = '1';
                })
                .catch(error => {
                    console.error('Error enhancing prompt:', error);
                    alert('Error enhancing prompt: ' + error.message);

                    // Reset button state
                    enhanceBtn.disabled = false;
                    enhanceBtn.textContent = 'Enhance';
                    enhanceBtn.style.opacity = '1';
                });
        });

        enhanceContainer.appendChild(enhanceBtn);

        // Style dropdown
        const styleSelect = document.createElement('select');
        styleSelect.id = 'fancyStyleSelect';
        styleSelect.style.cssText = `
        padding: 12px;
        border: 2px solid var(--border-color);
        border-radius: 5px;
        font-size: 16px;
        outline: none;
        background: var(--input-bg-color);
        color: var(--text-color);
        cursor: pointer;
    `;

        const styles = [
            { value: 'none', label: 'None' },
            { value: 'traditional', label: 'Traditional' },
            { value: 'simple', label: 'Simple' },
            { value: 'modern', label: 'Modern' },
            { value: 'vintage', label: 'Vintage' },
            { value: 'traditionalGraphic', label: 'Traditional Graphic' },
            { value: 'modernGraphic', label: 'Modern Graphic' },
            { value: 'simpleGraphic', label: 'Simple Graphic' },
            { value: 'vintageGraphic', label: 'Vintage Graphic' }
        ];




        styles.forEach(style => {
            const option = document.createElement('option');
            option.value = style.value;
            option.textContent = style.label;
            styleSelect.appendChild(option);
        });

        const sportSelect = document.createElement('select');
        sportSelect.id = 'fancySportSelect';
        sportSelect.style.cssText = `
        padding: 12px;
        border: 2px solid var(--border-color);
        border-radius: 5px;
        font-size: 16px;
        outline: none;
        background: var(--input-bg-color);
        color: var(--text-color);
        cursor: pointer;
    `;


        const sports = [
            { value: 'volleyball', label: 'Volleyball' },
            { value: 'basketball', label: 'Basketball' },
            { value: 'football', label: 'Football' },
            { value: 'soccer', label: 'Soccer' },
            { value: 'baseball', label: 'Baseball' },
            { value: 'lacrosse', label: 'Lacrosse' },
            { value: 'tennis', label: 'Tennis' },
            { value: 'golf', label: 'Golf' },
            { value: 'gymnastics', label: 'Gymnastics' },
            { value: 'swimming', label: 'Swimming' },
            { value: 'track', label: 'Track' },
            { value: 'field', label: 'Field' },
            { value: 'cycling', label: 'Cycling' },

        ];

        sports.forEach(sport => {
            const option = document.createElement('option');
            option.value = sport.value;
            option.textContent = sport.label;
            sportSelect.appendChild(option);
        });

        // Generate button
        const generateBtn = document.createElement('button');
        generateBtn.type = 'button';
        generateBtn.id = 'fancyGenerateBtn';
        generateBtn.textContent = 'Generate';
        generateBtn.style.cssText = `
        padding: 12px 24px;
        background: var(--button-emphasized-bg);
        color: white;
        border: none;
        border-radius: 5px;
        font-size: 16px;
        cursor: pointer;
        transition: background 0.3s;
    `;
        generateBtn.addEventListener('mouseenter', () => {
            generateBtn.style.opacity = '0.9';
        });
        generateBtn.addEventListener('mouseleave', () => {
            generateBtn.style.opacity = '1';
        });

        // Preview area
        const previewArea = document.createElement('div');
        previewArea.id = 'fancyPreviewArea';
        previewArea.style.cssText = `
        padding: 20px;
        border: 2px dashed var(--border-color);
        border-radius: 5px;
        min-height: 300px;
        flex: 1;
        display: flex;
        align-items: center;
        justify-content: center;
        background: var(--canvas-bg-color);
        overflow: auto;
    `;

        const previewText = document.createElement('p');
        previewText.textContent = 'Generated SVG will appear here...';
        previewText.style.cssText = `
        color: var(--text-muted);
        margin: 0;
        text-align: center;
    `;
        previewArea.appendChild(previewText);

        // Stroke controls container
        const strokeControlsContainer = document.createElement('div');
        strokeControlsContainer.id = 'fancyStrokeControls';
        strokeControlsContainer.style.cssText = `
        display: none;
        gap: 10px;
        align-items: center;
        padding: 15px;
        background: var(--highlight-color);
        border-radius: 5px;
        border: 1px solid var(--border-color);
    `;

        // Stroke button
        const strokeBtn = document.createElement('button');
        strokeBtn.id = 'fancyStrokeBtn';
        strokeBtn.textContent = 'Stroke';
        strokeBtn.type = 'button';
        strokeBtn.style.cssText = `
        padding: 10px 20px;
        background: var(--button-bg);
        color: var(--text-color);
        border: 1px solid var(--border-color);
        border-radius: 5px;
        font-size: 14px;
        cursor: pointer;
        transition: background 0.3s;
        display: none;
        width: 100%;
    `;
        strokeBtn.addEventListener('mouseenter', () => {
            strokeBtn.style.background = 'var(--button-hover-bg)';
        });
        strokeBtn.addEventListener('mouseleave', () => {
            strokeBtn.style.background = 'var(--button-bg)';
        });
        strokeBtn.addEventListener('click', () => {
            const isVisible = strokeControlsContainer.style.display !== 'none';
            strokeControlsContainer.style.display = isVisible ? 'none' : 'flex';
            if (!isVisible) {
                // Initialize stroke width input if not already set
                if (this.strokeWidth === 0) {
                    const strokeWidthInput = document.getElementById('fancyStrokeWidth');
                    if (strokeWidthInput) {
                        strokeWidthInput.value = 50;
                        this.strokeWidth = 50;
                        this.applyStrokeToPreview();
                    }
                }
            }
        });

        // Stroke width label
        const strokeWidthLabel = document.createElement('label');
        strokeWidthLabel.textContent = 'Stroke Width:';
        strokeWidthLabel.style.cssText = `
        color: var(--text-color);
        font-size: 14px;
        margin-right: 10px;
    `;

        // Stroke width input
        const strokeWidthInput = document.createElement('input');
        strokeWidthInput.id = 'fancyStrokeWidth';
        strokeWidthInput.type = 'number';
        strokeWidthInput.min = '0';
        strokeWidthInput.max = '200';
        strokeWidthInput.value = '0';
        strokeWidthInput.step = '1';
        strokeWidthInput.style.cssText = `
        padding: 6px 10px;
        border: 1px solid var(--border-color);
        border-radius: 4px;
        font-size: 14px;
        width: 80px;
        background: var(--input-bg-color);
        color: var(--text-color);
    `;
        strokeWidthInput.addEventListener('input', () => {
            this.strokeWidth = parseInt(strokeWidthInput.value) || 0;
            this.applyStrokeToPreview();
        });

        // Remove stroke button
        const removeStrokeBtn = document.createElement('button');
        removeStrokeBtn.textContent = 'Remove Stroke';
        removeStrokeBtn.style.cssText = `
        padding: 6px 12px;
        background: var(--button-bg);
        color: var(--text-color);
        border: 1px solid var(--border-color);
        border-radius: 4px;
        font-size: 12px;
        cursor: pointer;
        transition: background 0.3s;
        margin-left: auto;
    `;
        removeStrokeBtn.addEventListener('mouseenter', () => {
            removeStrokeBtn.style.background = 'var(--button-hover-bg)';
        });
        removeStrokeBtn.addEventListener('mouseleave', () => {
            removeStrokeBtn.style.background = 'var(--button-bg)';
        });
        removeStrokeBtn.addEventListener('click', () => {
            strokeWidthInput.value = '0';
            this.strokeWidth = 0;
            this.applyStrokeToPreview();
        });

        // Assemble stroke controls
        strokeControlsContainer.appendChild(strokeWidthLabel);
        strokeControlsContainer.appendChild(strokeWidthInput);
        strokeControlsContainer.appendChild(removeStrokeBtn);

        // Close button
        const closeBtn = document.createElement('button');
        closeBtn.textContent = '×';
        closeBtn.style.cssText = `
        position: absolute;
        top: 15px;
        right: 15px;
        background: none;
        border: none;
        font-size: 24px;
        cursor: pointer;
        color: var(--text-muted);
        padding: 0;
        width: 30px;
        height: 30px;
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 10;
        transition: color 0.3s;
    `;
        closeBtn.addEventListener('mouseenter', () => {
            closeBtn.style.color = 'var(--text-color)';
        });
        closeBtn.addEventListener('mouseleave', () => {
            closeBtn.style.color = 'var(--text-muted)';
        });
        closeBtn.addEventListener('click', () => {
            document.body.removeChild(popup);
        });

        //add an "apply" button
        const applyBtn = document.createElement('button');
        applyBtn.id = 'fancyApplyBtn';
        applyBtn.textContent = 'Save to Generations';
        applyBtn.style.cssText = `
        padding: 12px 24px;
        background: var(--button-emphasized-bg);
        color: white;
        border: none;
        border-radius: 5px;
        font-size: 16px;
        cursor: pointer;
        transition: opacity 0.3s;
        margin-top: 10px;
        display: none;
        width: 100%;
        flex-shrink: 0;
    `;
        applyBtn.addEventListener('mouseenter', () => {
            applyBtn.style.opacity = '0.9';
        });
        applyBtn.addEventListener('mouseleave', () => {
            applyBtn.style.opacity = '1';
        });
        applyBtn.addEventListener('click', () => {
            this.saveLogoFromString();
        });




        // Assemble left column
        form.appendChild(textInput);
        form.appendChild(enhanceContainer);
        form.appendChild(styleSelect);
        form.appendChild(sportSelect);
        form.appendChild(generateBtn);
        form.appendChild(strokeBtn);
        form.appendChild(strokeControlsContainer);
        leftColumn.appendChild(form);

        // Assemble right column
        rightColumn.appendChild(previewArea);
        rightColumn.appendChild(applyBtn);

        // Assemble two-column container
        twoColumnContainer.appendChild(leftColumn);
        twoColumnContainer.appendChild(rightColumn);

        // Assemble the popup
        popupContent.appendChild(closeBtn);
        popupContent.appendChild(header);
        popupContent.appendChild(twoColumnContainer);
        popup.appendChild(popupContent);


        // Add to page
        document.body.appendChild(popup);

        // Add drag functionality to header
        let isDragging = false;
        let currentX;
        let currentY;
        let initialX;
        let initialY;
        let xOffset = 0;
        let yOffset = 0;

        // Initialize popup position to center
        const updatePopupPosition = () => {
            // Wait for the element to be rendered
            setTimeout(() => {
                const rect = popupContent.getBoundingClientRect();
                initialX = (window.innerWidth - rect.width) / 2;
                initialY = (window.innerHeight - rect.height) / 2;
                xOffset = initialX;
                yOffset = initialY;
                popupContent.style.left = initialX + 'px';
                popupContent.style.top = initialY + 'px';
            }, 0);
        };

        // Set initial position
        updatePopupPosition();

        header.addEventListener('mousedown', dragStart);
        popup.addEventListener('mousemove', drag);
        popup.addEventListener('mouseup', dragEnd);
        popup.addEventListener('mouseleave', dragEnd);

        function dragStart(e) {
            if (e.target === header || header.contains(e.target)) {
                initialX = e.clientX - xOffset;
                initialY = e.clientY - yOffset;
                isDragging = true;
            }
        }

        function drag(e) {
            if (isDragging) {
                e.preventDefault();
                currentX = e.clientX - initialX;
                currentY = e.clientY - initialY;

                xOffset = currentX;
                yOffset = currentY;

                // Constrain to viewport bounds
                const rect = popupContent.getBoundingClientRect();
                const maxX = window.innerWidth - rect.width;
                const maxY = window.innerHeight - rect.height;

                xOffset = Math.max(0, Math.min(xOffset, maxX));
                yOffset = Math.max(0, Math.min(yOffset, maxY));

                popupContent.style.left = xOffset + 'px';
                popupContent.style.top = yOffset + 'px';
            }
        }

        function dragEnd(e) {
            initialX = currentX;
            initialY = currentY;
            isDragging = false;
        }

        // Handle window resize to keep popup in bounds
        window.addEventListener('resize', () => {
            const rect = popupContent.getBoundingClientRect();
            const maxX = window.innerWidth - rect.width;
            const maxY = window.innerHeight - rect.height;

            if (xOffset > maxX) xOffset = Math.max(0, maxX);
            if (yOffset > maxY) yOffset = Math.max(0, maxY);

            popupContent.style.left = xOffset + 'px';
            popupContent.style.top = yOffset + 'px';
        });

        // Add event listener for generate button
        generateBtn.addEventListener('click', () => {
            const text = textInput.value.trim();
            const style = styleSelect.value;
            const sport = sportSelect.value;
            if (text.length === 0) {
                alert('Please enter some text to generate');
                return;
            }

            // Show loading state
            previewText.textContent = 'Generating...';
            generateBtn.disabled = true;
            generateBtn.textContent = 'Generating...';
            generateBtn.style.opacity = '0.6';

            // Call the generation method
            this.createFancyTextPrompt(text, style, sport);
        });

        // Focus on text input
        textInput.focus();
    }

    saveLogo() {
        if (!this.lastGeneratedFile) {
            alert('No file to save');
            return;
        }

        let filename = this.lastGeneratedFile.split('/').pop();

        // Fetch the file from the URL and convert to Blob
        fetch(this.lastGeneratedFile)
            .then(response => response.blob())
            .then(blob => {
                // Create a File object from the blob
                const file = new File([blob], filename, { type: 'image/svg+xml' });

                const formData = new FormData();
                formData.append('svgFile', file);
                formData.append('path', '/svg/generations');

                return fetch(DT2024.server_path + '/graphics/savesvg', {
                    method: 'POST',
                    body: formData
                });
            })
            .then(response => {
                if (!response.ok) {
                    return response.text().then(text => {
                        let errorMsg = `HTTP error! status: ${response.status}`;
                        try {
                            const jsonError = JSON.parse(text);
                            errorMsg = jsonError.error || jsonError.message || errorMsg;
                        } catch (e) {
                            if (text.length < 200) errorMsg += ` - ${text}`;
                        }
                        throw new Error(errorMsg);
                    });
                }
                return response.json();
            })
            .then(data => {
                console.log('File saved successfully:', data);
                DT2024.alert("INFO:", "Logo saved successfully in the \"generations\" folder");
            })
            .catch(error => {
                console.error('Error saving file:', error);
                alert('Error saving file: ' + error.message);
            });
    }

    createFancyTextPrompt(text, textStyle, sport) {
        let prompt = text;
        let style = textStyle;
        let id = this.generateRandomString(10);

        // Determine endpoint based on style
        const endpoint = style === 'none' ? '/generateGraphic' : '/generatelogo';

        // Prepare request body based on endpoint
        let requestBody;
        if (style === 'none') {
            // For generateGraphic, send prompt directly
            requestBody = { prompt: prompt, id: id, style: style };
        } else {
            // For generatelogo, use existing format
            requestBody = { teamName: prompt, id: id, style: style, sport: sport };
        }

        fetch(`${this.aiserver}${endpoint}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(requestBody)
        }).then(response => response.json())
            .then(data => {
                console.log(data);
                // Handle response - generateGraphic might return different format

                if (data.svg) {
                    // generatelogo endpoint returns path
                    this.applyLogo(`${this.aiserver}${data.svg}`);
                } else {
                    console.error('Unexpected response format:', data);
                    alert('Error: Unexpected response format from server');
                }

                let genBut = document.getElementById('fancyGenerateBtn');
                genBut.disabled = false;
                genBut.textContent = 'Regenerate';
                genBut.style.opacity = '1';

            })
            .catch(error => {
                console.error('Error generating:', error);
                alert('Error generating graphic: ' + error.message);
                let genBut = document.getElementById('fancyGenerateBtn');
                genBut.disabled = false;
                genBut.textContent = 'Generate';
                genBut.style.opacity = '1';
            });

    }




    generateRandomString(length) {
        const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
        let result = '';
        const charactersLength = characters.length;
        for (let i = 0; i < length; i++) {
            result += characters.charAt(Math.floor(Math.random() * charactersLength));
        }
        return result;
    }




    // Make the function async to handle fetch
    async applyLogo(imageUrl, svgString = null) {
        //console.log(`Applying logo from: ${imageUrl}`);
        let fetchedSvgDoc; // Variable to hold the parsed fetched SVG document
        this.lastGeneratedFile = imageUrl;

        try {
            const parser = new DOMParser();
            if (svgString != null) {
                // Process SVG string for display
                let processedSvg = svgString.replace(/width="1024"/, `width="100%"`);
                processedSvg = processedSvg.replace(/height="1024"/, `height="100%"`);
                this.originalSvgString = svgString; // Store original for saving
                this.svgString = svgString; // Keep for compatibility

                // Reset stroke when loading new SVG
                this.strokeWidth = 0;
                const strokeWidthInput = document.getElementById('fancyStrokeWidth');
                if (strokeWidthInput) {
                    strokeWidthInput.value = '0';
                }
                const strokeControlsContainer = document.getElementById('fancyStrokeControls');
                if (strokeControlsContainer) {
                    strokeControlsContainer.style.display = 'none';
                }

                // Display in preview (will apply stroke if needed)
                this.displayPreview(processedSvg);

                // Show stroke button
                let strokeBtn = document.getElementById('fancyStrokeBtn');
                if (strokeBtn) {
                    strokeBtn.style.display = 'block';
                }

                // Parse the SVG string
                fetchedSvgDoc = parser.parseFromString(svgString, "image/svg+xml");

                // Check for parser errors
                const parserError = fetchedSvgDoc.querySelector('parsererror');
                if (parserError) {
                    console.error("Error parsing SVG string:", parserError.textContent);
                    throw new Error("Failed to parse SVG content.");
                }
            } else {
                // 1. Fetch the content of the generated SVG file
                const response = await fetch(imageUrl);
                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }
                let svgText = await response.text();
                let processedSvg = svgText.replace(/width="1024"/, `width="100%"`);
                processedSvg = processedSvg.replace(/height="1024"/, `height="100%"`);
                this.originalSvgString = svgText; // Store original for saving
                this.svgString = svgText; // Keep for compatibility

                // Reset stroke when loading new SVG
                this.strokeWidth = 0;
                const strokeWidthInput = document.getElementById('fancyStrokeWidth');
                if (strokeWidthInput) {
                    strokeWidthInput.value = '0';
                }
                const strokeControlsContainer = document.getElementById('fancyStrokeControls');
                if (strokeControlsContainer) {
                    strokeControlsContainer.style.display = 'none';
                }

                // Display in preview (will apply stroke if needed)
                this.displayPreview(processedSvg);

                // Show stroke button
                let strokeBtn = document.getElementById('fancyStrokeBtn');
                if (strokeBtn) {
                    strokeBtn.style.display = 'block';
                }

                // 2. Parse the fetched SVG text into a document object

                fetchedSvgDoc = parser.parseFromString(svgText, "image/svg+xml");

                // Check for parser errors
                const parserError = fetchedSvgDoc.querySelector('parsererror');
                if (parserError) {
                    console.error("Error parsing fetched SVG:", parserError.textContent);
                    console.error("SVG content that failed parsing:", svgText);
                    throw new Error("Failed to parse fetched SVG content.");
                }

                // Check if the root element is actually an SVG element
                if (!fetchedSvgDoc.documentElement || fetchedSvgDoc.documentElement.tagName.toLowerCase() !== 'svg') {
                    console.error("Fetched content does not appear to be a valid SVG document. Root element:", fetchedSvgDoc.documentElement?.tagName);
                    console.log("Full fetched text:", svgText);
                    throw new Error("Fetched content is not a valid SVG document.");
                }
            }

            console.log("Successfully parsed SVG document.");

        } catch (error) {
            const errorSource = svgString ? 'SVG string' : `URL ${imageUrl}`;
            console.error(`Error fetching or parsing SVG content from ${errorSource}:`, error);
            alert('Error processing SVG: ' + error.message);
            return; // Stop if fetching/parsing failed
        }

        // If parsing somehow failed and fetchedSvgDoc is not set
        if (!fetchedSvgDoc) {
            console.error("Parsing failed, cannot apply logo.");
            return;
        }



    }

    saveLogoFromString() {
        if (!this.svgString) {
            alert('No SVG content to save');
            return;
        }

        // Generate a unique filename if lastGeneratedFile is not a valid path
        let filename;
        if (this.lastGeneratedFile && this.lastGeneratedFile.includes('/')) {
            filename = this.lastGeneratedFile.split('/').pop();
        } else {
            // Generate a unique filename with timestamp
            const timestamp = Date.now();
            const randomStr = this.generateRandomString(6);
            filename = `generated_${timestamp}_${randomStr}.svg`;
        }

        // Ensure filename ends with .svg
        if (!filename.endsWith('.svg')) {
            filename += '.svg';
        }

        // Use original SVG string without stroke modifications
        let processedSvg = this.originalSvgString || this.svgString;

        // Restore dimensions
        processedSvg = processedSvg.replace(/width="100%"/, `width="1024"`);
        processedSvg = processedSvg.replace(/height="100%"/, `height="1024"`);

        // Only apply stroke if user has set a stroke width > 0
        if (this.strokeWidth > 0) {
            processedSvg = processedSvg.replace(/fill="[^"]*"/g, `fill="black" stroke="white" stroke-width="${this.strokeWidth}" style="paint-order: stroke;" `);
        }


        // Create a Blob from the SVG string
        const blob = new Blob([processedSvg], { type: 'image/svg+xml' });
        const file = new File([blob], filename, { type: 'image/svg+xml' });

        const formData = new FormData();
        formData.append('svgFile', file);
        formData.append('path', '/svg/generations');

        fetch(DT2024.server_path + '/graphics/savesvg', {
            method: 'POST',
            body: formData
        })
            .then(response => {
                if (!response.ok) {
                    return response.text().then(text => {
                        let errorMsg = `HTTP error! status: ${response.status}`;
                        try {
                            const jsonError = JSON.parse(text);
                            errorMsg = jsonError.error || jsonError.message || errorMsg;
                        } catch (e) {
                            if (text.length < 200) errorMsg += ` - ${text}`;
                        }
                        throw new Error(errorMsg);
                    });
                }
                return response.json();
            })
            .then(data => {
                console.log('File saved successfully:', data);
                DT2024.alert("INFO:", "Logo saved successfully to \"generations\" folder");
                //hide the save button
                let applyBtn = document.getElementById('fancyApplyBtn');
                applyBtn.style.display = 'none';

                DT2024.reloadGraphics();
            })
            .catch(error => {
                console.error('Error saving file:', error);
                alert('Error saving file: ' + error.message);
            });
    }

    displayPreview(svgContent) {
        // Apply stroke if needed before displaying
        let contentToDisplay = svgContent;
        if (this.strokeWidth > 0) {
            // Remove any existing stroke attributes first
            contentToDisplay = contentToDisplay.replace(/\s+stroke="[^"]*"/g, '');
            contentToDisplay = contentToDisplay.replace(/\s+stroke-width="[^"]*"/g, '');
            contentToDisplay = contentToDisplay.replace(/\s+style="[^"]*paint-order[^"]*"/g, '');
            contentToDisplay = contentToDisplay.replace(/\s+style="[^"]*"/g, (match) => {
                // Remove paint-order from style if present, keep other styles
                return match.replace(/paint-order:\s*stroke;?\s*/g, '').replace(/;\s*;/g, ';');
            });

            // Apply stroke
            contentToDisplay = contentToDisplay.replace(/fill="[^"]*"/g, (match) => {
                return `${match} stroke="white" stroke-width="${this.strokeWidth}" style="paint-order: stroke;"`;
            });
        }

        let preview = document.getElementById('fancyPreviewArea');
        if (preview) {
            preview.innerHTML = contentToDisplay;
        }
        let applyBtn = document.getElementById('fancyApplyBtn');
        if (applyBtn) {
            applyBtn.style.display = 'block';
        }
    }

    applyStrokeToPreview() {
        if (!this.originalSvgString && !this.svgString) {
            return; // No SVG loaded yet
        }

        // Get the SVG content (use original if available, otherwise use modified)
        let svgContent = this.originalSvgString || this.svgString;

        // Process for display
        let processedSvg = svgContent.replace(/width="1024"/, `width="100%"`);
        processedSvg = processedSvg.replace(/height="1024"/, `height="100%"`);

        // Update preview using displayPreview which handles stroke application
        this.displayPreview(processedSvg);
    }
}

export default FancyTextGenerator;
