require('dotenv').config();
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const { PNG } = require('pngjs');
const ImageTracer = require('imagetracerjs');
const { GoogleGenAI, Modality } = require("@google/genai");
const potrace = require('potrace');

const os = require('os');
const app = express();

// --- CORS Configuration ---
// Define the list of allowed origins
const allowedOrigins = [
    'http://localhost:8080',
    'http://localhost:5173',
    'http://localhost:3000',
    'http://localhost:3001', // Add this to allow same-origin requests
    'https://amorphic-print-server-122207059060.europe-north2.run.app'
];

const corsOptions = {
    origin: function (origin, callback) {
        console.log('CORS check: Request Origin:', origin); // Log the incoming origin
        // Allow requests with no origin (like mobile apps or curl requests)
        if (!origin) {
            console.log('CORS check: No origin, allowing.');
            return callback(null, true);
        }

        // Allow all localhost origins for development
        if (origin.startsWith('http://localhost') || origin.startsWith('http://127.0.0.1')) {
            console.log(`CORS check: Localhost Origin ${origin} allowed.`);
            return callback(null, true);
        }

        if (allowedOrigins.indexOf(origin) !== -1) {
            console.log(`CORS check: Origin ${origin} allowed.`);
            return callback(null, true);
        } else {
            const msg = `CORS check: Origin ${origin} not allowed by CORS policy.`;
            console.error(msg);
            return callback(new Error(msg), false);
        }
    }
};

// CORS Configuration
// SPECIFICALLY ALLOW ALL ORIGINS FOR /temp folder removed as we are not serving static files anymore

// Use cors middleware with specific options
app.use(cors(corsOptions));


app.use(express.json({ limit: '50mb' })); // Increase limit to handle large base64 images
const port = process.env.PORT || 3001; // Change the port number here

const traditional = "in a very clean,dynamic, cursive script style reminiscent of baseball logos. Solid Black on Solid White Background. Emphasize elegant, flowing letterforms with prominent swashes on the initial and final letters, and potentially others for stylistic effect. The overall impression should be clean, classic, energetic.";
const simple = "using only lettering in a clean, bold, sans-serif typeface. Solid Black on Solid White Background. Emphasize straightforward letterforms with excellent legibility. No unnecessary embellishments or flourishes. The overall impression should be minimalist, strong, and enduring."
const modern = "using only lettering in a sleek, geometric sans-serif typeface with a contemporary aesthetic. Solid Black on Solid White Background. Emphasize clean lines, sharp angles, and subtle dynamic elements like a slight forward slant or controlled negative space. The overall impression should be cutting-edge, sophisticated, and energetic."
const vintage = "in a classic, nostalgic typeface reminiscent of mid-20th-century baseball logos. Solid Black on Solid White Background. Emphasize robust slab serifs, distinctive block letters, or a sturdy, characterful script. Letterforms should evoke a handcrafted, timeless feel without being distressed. The overall impression should be old-school, authentic, and timelessly retro."
const traditionalGraphic = "an iconic, emblematic baseball graphic logo. Solid Black on Solid White Background. Incorporate classic sports imagery such as a stylized item from the sport, perhaps integrated within a shield, crest, or a robust initial of the team name. Emphasize strong, clean lines and a balanced, enduring composition that feels timeless and energetic."

const simpleGraphic = "a minimalist and impactful graphic logo. Solid Black on Solid White Background. Feature a single, highly stylized graphic element representing an item from the sport, or an abstract symbol of speed and power. The design should be reduced to its essential form, using clean, bold lines and negative space effectively. The overall impression should be stark, modern, and immediately recognizable."

const modernGraphic = "a sleek, dynamic, and contemporary graphic logo. Solid Black on Solid White Background. Utilize geometric shapes, sharp angles, and strong directional lines to convey speed, precision, and forward momentum. Consider abstract interpretations of an item from the sport, or even an integrated initial of the team name. Leverage negative space creatively to add depth and interest. The overall impression should be cutting-edge, sophisticated, and powerfully energetic."

const vintageGraphic = "a nostalgic, classic graphic logo. Solid Black on Solid White Background. Incorporate elements reminiscent of mid-20th-century sports design, such as a traditional, often anthropomorphic, animal or character mascot, or a robust, stylized emblem featuring an item from the sport, or a classic star/ribbon motif. Emphasize a bold, slightly simplified, and sturdy design that evokes a handcrafted, authentic feel without being distressed. The overall impression should be old-school, charming, and enduringly retro."

const petheadprompt = `
Make a high-resolution, realistic photo cutout of only the pet’s head and ears. 
Crucially, the pet’s original facial expression and head orientation must be perfectly preserved. 
Remove the entire neck, chest, and body. The cutout edge must tightly yet smoothly follow the real shape of the fur and ears, but not whiskers or other small details — no straight cuts or flat mask edges. Keep all fine fur detail. 
Add a thin, clean white outline that exactly matches the head shape, like a precise sticker border. 
Make the cutout image fill the image frame as much as possible, with only a narrow area around the cutout.
Place the cutout on a solid pure black background (RGB 0,0,0). 
Keep the look fully photographic with sharp detail and real lighting. 
Fix any red-eye or noise, and do not add shadows, filters, or stylized effects.
` ;

const petheadpromptnooutline = `
Make a high-resolution, realistic photo cutout of only the pet’s head and ears. 
Crucially, the pet’s original facial expression and head orientation must be perfectly preserved. 
Remove the entire neck, chest, and body. The cutout edge must tightly follow the real shape of the fur and ears — no straight cuts or flat mask edges. Keep all fine fur detail. 
Make the cutout image fill the image frame as much as possible, with only a narrow area around the cutout.
Place the cutout on a solid pure white background (RGB 255,255,255). 
Keep the look fully photographic with sharp detail and real lighting. 
Fix any red-eye or noise, and do not add shadows, filters, or stylized effects.
` ;

// Map style names to their descriptions
const styleDescriptions = {
    traditional: traditional,
    simple: simple,
    modern: modern,
    vintage: vintage,
    traditionalGraphic: traditionalGraphic,
    simpleGraphic: simpleGraphic,
    modernGraphic: modernGraphic,
    vintageGraphic: vintageGraphic
};

const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const tempDir = os.tmpdir();

// CORS configuration moved to top of file

// Middleware to serve static files from the 'public' directory
// This should come AFTER CORS if you want CORS to apply to static files too.
app.use(express.static(path.join(__dirname, '/public')));

// Middleware to parse JSON bodies (if you plan to send prompts in the body)
// app.use(express.json()); // This was a duplicate, removed. The one at the top is sufficient.

// Define the /ai route
app.get('/ai', (req, res) => {
    // Get the prompt from the query parameters (e.g., /ai?prompt=a%20cat%20in%20space)
    const prompt = req.query.prompt;

    if (!prompt) {
        return res.status(400).send('Please provide a prompt in the query parameter, e.g., /ai?prompt=your_image_description');
    }

    console.log(`Received prompt: "${prompt}"`);

    // --- Image Generation/Retrieval Logic Goes Here ---
    // In a real application, you would integrate with an AI image generation API
    // (like DALL-E, Stable Diffusion, Midjourney API, etc.) or retrieve a
    // pre-generated image based on the prompt.

    // For this example, we'll simulate returning an image by sending a placeholder
    // or a message indicating success. To actually return an image file,
    // you would use res.sendFile() or stream the image data.

    // Example: Sending a placeholder image (you'd need a placeholder.png file)
    // res.sendFile(__dirname + '/placeholder.png');

    // Example: Sending a simple text response indicating success
    res.status(200).send(`Successfully received prompt "${prompt}". This is where the generated image would be returned.`);

    // Example: Sending JSON response (if the API returns image URLs)
    // res.json({
    //   prompt: prompt,
    //   imageUrl: 'https://example.com/path/to/generated_image.png'
    // });
});



app.post('/generatelogo', async (req, res) => {
    console.log("Generating logo");
    if (!req.body) {
        console.log("No body");
        return res.status(400).send({ error: "No body" });
    }
    const teamName = req.body.teamName;
    const styleKey = req.body.style; // e.g., "traditional", "simple"
    const sport = req.body.sport;

    //remove any non-alphanumeric characters or spaces from the team name
    let cleanTeamName = teamName.replace(/[^a-zA-Z0-9]/g, '');
    cleanTeamName = cleanTeamName.replace(/\s+/g, '');

    if (!teamName) {
        console.log("Team name is required");
        return res.status(400).send({ error: "Team name is required" });
    }

    if (!styleKey || !styleDescriptions[styleKey]) {
        console.log(`Invalid or missing style: ${styleKey}. Available styles: ${Object.keys(styleDescriptions).join(', ')}`);
        return res.status(400).send({ error: `Invalid or missing style. Please use one of: ${Object.keys(styleDescriptions).join(', ')}` });
    }

    const selectedStyleDescription = styleDescriptions[styleKey]; // Get the actual description string

    const promptText = `Generate a logo for a ${sport} team called ${teamName} ${selectedStyleDescription}`; // Use the looked-up description
    console.log("PROMPT: " + promptText);
    const backgroundRemove = true;

    if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true });
    }

    const pngFileName = cleanTeamName + "_" + styleKey + "_" + Date.now() + ".png";
    const svgFileName = cleanTeamName + "_" + styleKey + "_" + Date.now() + ".svg";
    const pngFilePath = path.join(tempDir, pngFileName);
    const svgFilePath = path.join(tempDir, svgFileName);

    try {
        const response = await genAI.models.generateContent({
            model: "gemini-2.5-flash-image",
            contents: [{ parts: [{ text: promptText }] }],
            config: {
                responseModalities: [Modality.TEXT, Modality.IMAGE],
            },
        });

        /* const responseFilePath = path.join(tempDir, `gemini_response_${Date.now()}.json`);
         try {
             fs.writeFileSync(responseFilePath, JSON.stringify(response, null, 2));
             console.log(`Full Gemini response written to: ${responseFilePath}`);
         } catch (writeError) {
             console.error("Error writing Gemini response to file:", writeError);
         }*/

        let base64ImageData = null;

        if (response && response.candidates && response.candidates.length > 0) {
            const candidate = response.candidates[0];
            if (candidate.content && candidate.content.parts && candidate.content.parts.length > 0) {
                for (const part of candidate.content.parts) {
                    if (part.inlineData && part.inlineData.data) {
                        base64ImageData = part.inlineData.data;
                        console.log("Found image data in response.candidates[0].content.parts[...].inlineData.data");
                        break;
                    } else if (part.text) {
                        console.log("Found text part:", part.text);
                    }
                }
            } else {
                console.error("Candidate found, but no content or parts array.");
            }
        } else {
            console.error("No candidates array found in the Gemini response.");
        }

        if (!base64ImageData) {
            console.error("Failed to extract base64ImageData using the corrected logic. Check the response file/structure again.");
            return res.status(500).send({ error: "Failed to extract image data from Gemini response structure." });
        }

        try {
            const pngBuffer = Buffer.from(base64ImageData, "base64");

            fs.writeFileSync(pngFilePath, pngBuffer);
            console.log("Image saved as " + pngFilePath);

            const png = PNG.sync.read(pngBuffer);

            const myImageData = {
                width: png.width,
                height: png.height,
                data: png.data
            };

            const options = {
                colorsampling: 0,
                numberofcolors: 2,
                pal: [{ r: 0, g: 0, b: 0, a: 1 }, { r: 255, g: 255, b: 255, a: 1 }],

            }

            let usePotrace = true;

            const parameters = {
                threshold: 240,
                turdSize: 0,
                optTolerance: 0
            }

            if (usePotrace) {
                potrace.trace(pngFilePath, parameters, (err, svg) => {
                    if (err) {
                        console.error("Error during potrace:", err);
                        // cleanup even on error
                        try { if (fs.existsSync(pngFilePath)) fs.unlinkSync(pngFilePath); } catch (e) { }
                        res.status(500).send({ error: "Failed to process image or save SVG." });
                    } else {
                        console.log("SVG generated");
                        // svg = svg.replace(/fill="[^"]*"/g, '');
                        svg = svg.replace(/stroke="[^"]*"/g, '');
                        svg = svg.replace(/stroke-width="[^"]*"/g, '');

                        // Cleanup
                        try {
                            fs.unlinkSync(pngFilePath);
                            // We didn't write the SVG to disk in this path (potrace returns string), 
                            // but if potrace wrote it (it doesn't in this callback mode usually), we'd delete it.
                            // The original code was writing it manually: fs.writeFileSync(svgFilePath, svg);
                            // We can skip writing to disk entirely if we just return the string.
                        } catch (cleanupErr) {
                            console.error("Error cleaning up temp files:", cleanupErr);
                        }

                        res.send({
                            success: true,
                            svg: svg
                        });
                    }
                });

            } else {
                let svgString = ImageTracer.imagedataToSVG(myImageData, options);
                if (backgroundRemove) {
                    console.log("Removing background");
                    svgString = svgString.replace(/stroke="[^"]*"/g, '');
                    svgString = svgString.replace(/stroke-width="[^"]*"/g, '');
                    svgString = svgString.replace(/opacity="[^"]*"/g, '');

                    svgString = svgString.replace(/<path d="[^"]*M 0 0[^"]*"/g, '');

                    const enableBackgroundRemoval = true;

                    const lightFillThreshold = 220;

                    svgString = svgString.replace(
                        /(<path)([^>]*?)fill="rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)"([^>]*?)(\/?>)/g,
                        function (fullMatch, openingTag, attrsBeforeFill, rStr, gStr, bStr, attrsAfterFill, closingTagPart) {
                            const r = parseInt(rStr, 10);
                            const g = parseInt(gStr, 10);
                            const b = parseInt(bStr, 10);

                            const isLightFill = r > lightFillThreshold && g > lightFillThreshold && b > lightFillThreshold;

                            if (enableBackgroundRemoval) {
                                if (isLightFill) {
                                    return '';
                                } else {
                                    return `${openingTag}${attrsBeforeFill}${attrsAfterFill}${closingTagPart}`;
                                }
                            } else {
                                if (isLightFill) {
                                    return fullMatch;
                                } else {
                                    return `${openingTag}${attrsBeforeFill}${attrsAfterFill}${closingTagPart}`;
                                }
                            }
                        }
                    );
                }

                fs.writeFileSync(svgFilePath, svgString);
                console.log("SVG generated with 'smoothed' preset");

                const svgContent = fs.readFileSync(svgFilePath, 'utf8'); // Read back the SVG we just modified and wrote

                // Cleanup
                try {
                    fs.unlinkSync(pngFilePath);
                    fs.unlinkSync(svgFilePath);
                } catch (cleanupErr) {
                    console.error("Error cleaning up temp files:", cleanupErr);
                }

                res.send({
                    success: true,
                    svg: svgContent
                });
            }

        } catch (traceOrFileError) {
            console.error("Error during PNG processing for ImageTracer, tracing, or SVG saving:", traceOrFileError);
            res.status(500).send({ error: "Failed to process image or save SVG." });
        }

    } catch (error) {
        console.error("Error calling Gemini API:", error);
        res.status(500).send({ error: "Failed to generate logo via Gemini API.", details: error.message });
    }
});

app.post('/generateGraphic', async (req, res) => {
    console.log("Generating logo");
    if (!req.body) {
        console.log("No body");
        return res.status(400).send({ error: "No body" });
    }

    const styleKey = req.body.style; // e.g., "traditional", "simple"
    const prompt = req.body.prompt;

    if (!prompt) {
        console.log("Prompt is required");
        return res.status(400).send({ error: "Prompt is required" });
    }




    if (styleKey == "traditionalGraphic" || styleKey == "simpleGraphic" || styleKey == "modernGraphic" || styleKey == "vintageGraphic") {
        let selectedStyleDescription = styleDescriptions[styleKey]; // Get the actual description string
        promptText = `${prompt} ${selectedStyleDescription}`;
    } else {
        promptText = prompt + "Solid Black on Solid White Background.";
    }

    console.log("PROMPT: " + promptText);
    const backgroundRemove = true;

    if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true });
    }

    const cleanTeamName = prompt.replace(/[^a-zA-Z0-9]/g, '').slice(0, 20);

    const pngFileName = cleanTeamName + "_" + styleKey + "_" + Date.now() + ".png";
    const svgFileName = cleanTeamName + "_" + styleKey + "_" + Date.now() + ".svg";
    const pngFilePath = path.join(tempDir, pngFileName);
    const svgFilePath = path.join(tempDir, svgFileName);

    try {
        const response = await genAI.models.generateContent({
            model: "gemini-2.5-flash-image",
            contents: [{ parts: [{ text: promptText }] }],
            config: {
                responseModalities: [Modality.TEXT, Modality.IMAGE],
            },
        });

        /* const responseFilePath = path.join(tempDir, `gemini_response_${Date.now()}.json`);
         try {
             fs.writeFileSync(responseFilePath, JSON.stringify(response, null, 2));
             console.log(`Full Gemini response written to: ${responseFilePath}`);
         } catch (writeError) {
             console.error("Error writing Gemini response to file:", writeError);
         }*/

        let base64ImageData = null;

        if (response && response.candidates && response.candidates.length > 0) {
            const candidate = response.candidates[0];
            if (candidate.content && candidate.content.parts && candidate.content.parts.length > 0) {
                for (const part of candidate.content.parts) {
                    if (part.inlineData && part.inlineData.data) {
                        base64ImageData = part.inlineData.data;
                        console.log("Found image data in response.candidates[0].content.parts[...].inlineData.data");
                        break;
                    } else if (part.text) {
                        console.log("Found text part:", part.text);
                    }
                }
            } else {
                console.error("Candidate found, but no content or parts array.");
            }
        } else {
            console.error("No candidates array found in the Gemini response.");
        }

        if (!base64ImageData) {
            console.error("Failed to extract base64ImageData using the corrected logic. Check the response file/structure again.");
            return res.status(500).send({ error: "Failed to extract image data from Gemini response structure." });
        }

        try {
            const pngBuffer = Buffer.from(base64ImageData, "base64");

            fs.writeFileSync(pngFilePath, pngBuffer);
            console.log("Image saved as " + pngFilePath);

            const png = PNG.sync.read(pngBuffer);

            const myImageData = {
                width: png.width,
                height: png.height,
                data: png.data
            };

            const options = {
                colorsampling: 0,
                numberofcolors: 2,
                pal: [{ r: 0, g: 0, b: 0, a: 1 }, { r: 255, g: 255, b: 255, a: 1 }],

            }

            let usePotrace = true;

            const parameters = {
                threshold: 240,
                turdSize: 0,
                optTolerance: 0
            }

            if (usePotrace) {
                potrace.trace(pngFilePath, parameters, (err, svg) => {
                    if (err) {
                        console.error("Error during potrace:", err);
                        try { if (fs.existsSync(pngFilePath)) fs.unlinkSync(pngFilePath); } catch (e) { }
                        res.status(500).send({ error: "Failed to process image or save SVG." });
                    } else {
                        console.log("SVG generated");
                        // svg = svg.replace(/fill="[^"]*"/g, '');
                        svg = svg.replace(/stroke="[^"]*"/g, '');
                        svg = svg.replace(/stroke-width="[^"]*"/g, '');

                        // Cleanup
                        try {
                            fs.unlinkSync(pngFilePath);
                        } catch (cleanupErr) {
                            console.error("Error cleaning up temp files:", cleanupErr);
                        }

                        res.send({
                            success: true,
                            svg: svg
                        });
                    }
                });

            } else {
                let svgString = ImageTracer.imagedataToSVG(myImageData, options);
                if (backgroundRemove) {
                    console.log("Removing background");
                    svgString = svgString.replace(/stroke="[^"]*"/g, '');
                    svgString = svgString.replace(/stroke-width="[^"]*"/g, '');
                    svgString = svgString.replace(/opacity="[^"]*"/g, '');

                    svgString = svgString.replace(/<path d="[^"]*M 0 0[^"]*"/g, '');

                    const enableBackgroundRemoval = true;

                    const lightFillThreshold = 220;

                    svgString = svgString.replace(
                        /(<path)([^>]*?)fill="rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)"([^>]*?)(\/?>)/g,
                        function (fullMatch, openingTag, attrsBeforeFill, rStr, gStr, bStr, attrsAfterFill, closingTagPart) {
                            const r = parseInt(rStr, 10);
                            const g = parseInt(gStr, 10);
                            const b = parseInt(bStr, 10);

                            const isLightFill = r > lightFillThreshold && g > lightFillThreshold && b > lightFillThreshold;

                            if (enableBackgroundRemoval) {
                                if (isLightFill) {
                                    return '';
                                } else {
                                    return `${openingTag}${attrsBeforeFill}${attrsAfterFill}${closingTagPart}`;
                                }
                            } else {
                                if (isLightFill) {
                                    return fullMatch;
                                } else {
                                    return `${openingTag}${attrsBeforeFill}${attrsAfterFill}${closingTagPart}`;
                                }
                            }
                        }
                    );
                }

                fs.writeFileSync(svgFilePath, svgString);
                console.log("SVG generated with 'smoothed' preset");

                const svgContent = fs.readFileSync(svgFilePath, 'utf8');

                // Cleanup
                try {
                    fs.unlinkSync(pngFilePath);
                    fs.unlinkSync(svgFilePath);
                } catch (cleanupErr) {
                    console.error("Error cleaning up temp files:", cleanupErr);
                }

                res.send({
                    success: true,
                    svg: svgContent
                });
            }

        } catch (traceOrFileError) {
            console.error("Error during PNG processing for ImageTracer, tracing, or SVG saving:", traceOrFileError);
            res.status(500).send({ error: "Failed to process image or save SVG." });
        }

    } catch (error) {
        console.error("Error calling Gemini API:", error);
        res.status(500).send({ error: "Failed to generate logo via Gemini API.", details: error.message });
    }
});

app.post('/schoolsearch', async (req, res) => {
    console.log("School search");
    const schoolName = req.body.schoolName;
    if (!schoolName) {
        console.log("School name is required");
        return res.status(400).send({ error: "School name is required" });
    }
    const promptText = `What are the team colors and team name for ${schoolName} ? Please reply with a json object containing school-name, team-name, color1, color2, etc. The available colors are: "black", "white", "brown", "red", "blue", "green", "yellow", "purple", "orange", "gray", "silver", "gold", "beige", "tan", "sand", "khaki", "light brown", "dark gray", "charcoal gray", "slate gray", "light beige", "cream", "off-white", "ivory", "teal", "dark cyan", "blue-green", "turquoise". Do not use other color names, but choose the most appropriate color from the list.`;

    try {
        const response = await genAI.models.generateContent({
            model: "gemini-2.5-flash-preview-05-20",
            contents: [{ parts: [{ text: promptText }] }],
        });

        // Check if the response structure is valid and contains text
        if (response && response.candidates && response.candidates.length > 0 &&
            response.candidates[0].content && response.candidates[0].content.parts &&
            response.candidates[0].content.parts.length > 0 && response.candidates[0].content.parts[0].text) {

            let responseText = response.candidates[0].content.parts[0].text;
            console.log("Received text response from Gemini:", responseText);

            // Remove markdown fences if present
            if (responseText.startsWith("```json")) {
                responseText = responseText.substring(responseText.indexOf("{"), responseText.lastIndexOf("}") + 1);
            } else if (responseText.startsWith("```")) {
                // Handle cases where it might just be ``` without json
                responseText = responseText.substring(responseText.indexOf("{"), responseText.lastIndexOf("}") + 1);
            }

            try {
                // Attempt to parse the text as JSON
                const jsonResponse = JSON.parse(responseText);
                console.log("Parsed JSON response:", jsonResponse);
                res.json(jsonResponse); // Send the parsed JSON object
            } catch (parseError) {
                console.error("Error parsing Gemini response text as JSON:", parseError);
                // Send the raw text if JSON parsing fails, or an error message
                res.status(500).send({
                    error: "Failed to parse Gemini response as JSON.",
                    rawResponseText: responseText, // Include the raw text for debugging
                    details: parseError.message
                });
            }

        } else {
            console.error("Gemini response structure is not as expected or no text part found.");
            console.log("Full Gemini response:", JSON.stringify(response, null, 2)); // Log the full response for debugging
            res.status(500).send({ error: "Failed to get valid text response from Gemini." });
        }

    } catch (error) {
        console.error("Error calling Gemini API for school search:", error);
        res.status(500).send({ error: "Failed to perform school search via Gemini API.", details: error.message });
    }
});




app.get('/listmodels', async (req, res) => {
    try {
        // Note: The method to list models might be different, e.g., genAI.listModels() or similar.
        // Please consult the official @google/genai SDK documentation for the correct method.
        const models = await genAI.models.list(); // Hypothetical method, check SDK docs

        // The structure of the response from list() will depend on the SDK.
        // It might be an array of model objects or an iterator.
        // For this example, we'll assume it's an array of objects with a 'name' property.

        let modelList = [];
        if (Array.isArray(models)) { // Or check if it's an iterable and convert
            modelList = models.map(model => model.name || model.id || model); // Adjust based on actual structure
        } else if (models && typeof models[Symbol.asyncIterator] === 'function') {
            for await (const model of models) {
                modelList.push(model.name || model.id || model); // Adjust based on actual structure
            }
        } else {
            // Fallback or error if the structure is unexpected
            console.warn("Unexpected model list format:", models);
            // Attempt to send as is, or send an error
            return res.status(200).json({ message: "Could not parse model list as expected, see server logs.", rawResponse: models });
        }

        res.json({ availableModels: modelList });
    } catch (error) {
        console.error("Error fetching available models:", error);
        res.status(500).send({ error: "Failed to fetch available models from Gemini API.", details: error.message });
    }
});

const fileToGenerativePart = (base64Data) => {
    const match = base64Data.match(/^data:(image\/\w+);base64,(.*)$/);
    if (!match) {
        throw new Error('Invalid base64 image data format. Expected "data:image/jpeg;base64,..."');
    }
    const mimeType = match[1];
    const data = match[2];

    return {
        inlineData: {
            data: data,
            mimeType: mimeType,
        },
    };
}

app.post('/vton', async (req, res) => {
    console.log("VTON");
    const image = req.body.image; // Expecting a base64 string
    const prompt = req.body.prompt;

    const tryOnImage = await generateTryOnImage(prompt, image);
    res.json({ tryOnImage: tryOnImage });

});

app.post('/openprompt', async (req, res) => {
    console.log("Open Prompt");

    try {
        // Input validation
        if (!req.body) {
            console.log("No request body provided");
            return res.status(400).json({ error: "No request body provided" });
        }

        const prompt = req.body.prompt;
        const image = req.body.image;

        if (!prompt) {
            console.log("Prompt is required");
            return res.status(400).json({ error: "Prompt is required" });
        }

        if (!image) {
            console.log("Image is required");
            return res.status(400).json({ error: "Image is required" });
        }

        console.log("Generating image with prompt:", prompt);
        const openPromptImage = await generateOpenPromptImage(prompt, image);

        if (!openPromptImage) {
            console.log("No image generated");
            return res.status(500).json({ error: "Failed to generate image from AI service" });
        }

        res.json({ openPromptImage: openPromptImage });

    } catch (error) {
        console.error("Error in /openprompt endpoint:", error);

        // Check if it's an AI service error with specific details
        if (error.message && error.message.includes("AI service")) {
            return res.status(500).json({
                error: "AI service error",
                details: error.message,
                aiError: true
            });
        }

        // Check if it's an API key error
        if (error.message && error.message.includes("API_KEY")) {
            return res.status(500).json({
                error: "Configuration error",
                details: "API key not configured properly",
                configError: true
            });
        }

        // Check if it's an image format error
        if (error.message && error.message.includes("Invalid base64")) {
            return res.status(400).json({
                error: "Invalid image format",
                details: error.message,
                formatError: true
            });
        }

        // Generic error fallback
        return res.status(500).json({
            error: "Internal server error",
            details: error.message || "An unexpected error occurred"
        });
    }
});

app.post('/promptenhancer', async (req, res) => {
    console.log("Prompt Enhancer");
    try {
        const prompt = req.body.prompt;
        if (!prompt) {
            return res.status(400).json({ error: "A prompt is required to be enhanced." });
        }

        const enhancedPrompt = await enhancePrompt(prompt);
        res.json({ enhancedPrompt: enhancedPrompt });

    } catch (error) {
        console.error("Error in /promptenhancer endpoint:", error);
        res.status(500).json({
            error: "Failed to enhance prompt.",
            details: error.message
        });
    }
});

const enhancePrompt = async (prompt) => {
    if (!process.env.GEMINI_API_KEY) {
        throw new Error("API_KEY environment variable not set");
    }

    const metaPrompt = `You are an expert prompt enhancer for a black and white graphic generation AI. Your task is to take a user's simple prompt and refine it to create clean, simple graphics suitable for clothing decals and apparel printing.

    **Rules:**
    - The final enhanced prompt must be a maximum of 40 words.
    - Do NOT mention colors, shadows, shading, or gradients. The image will be purely black and white.
    - Emphasize SIMPLICITY. Focus on clean lines, bold shapes, and iconic imagery.
    - Describe the subject as a simple silhouette, line art, or minimal graphic design.
    - Avoid overly detailed or complex descriptions. Keep it straightforward and printable.
    - Only return the enhanced prompt itself, without any introductory phrases.

    **User's Prompt:** "${prompt}"`;

    try {
        const response = await genAI.models.generateContent({
            model: "gemini-2.5-flash",
            contents: [{ parts: [{ text: metaPrompt }] }],
        });

        if (response?.candidates?.[0]?.content?.parts?.[0]?.text) {
            let enhancedPrompt = response.candidates[0].content.parts[0].text;
            return enhancedPrompt.trim();
        } else {
            console.error("Gemini response structure for prompt enhancer is not as expected.", JSON.stringify(response, null, 2));
            throw new Error("Failed to get a valid response from the AI service for prompt enhancement.");
        }
    } catch (error) {
        console.error("Error calling Gemini API for prompt enhancement:", error);
        throw new Error(`The AI service failed to process the enhancement request: ${error.message}`);
    }
};


app.post('/petcutout', async (req, res) => {
    console.log("Pet Cutout");

    try {
        // Input validation
        if (!req.body) {
            console.log("No request body provided");
            return res.status(400).json({ error: "No request body provided" });
        }

        let prompt = petheadprompt;
        const image = req.body.image;

        let nooutline = false;

        if (req.body.nooutline) {
            prompt = petheadpromptnooutline;
            nooutline = true;
        }
        if (!prompt) {
            console.log("Prompt is required");
            return res.status(400).json({ error: "Prompt is required" });
        }

        if (!image) {
            console.log("Image is required");
            return res.status(400).json({ error: "Image is required" });
        }

        console.log("Generating image with prompt:", prompt);
        const openPromptImage = await generateOpenPromptImage(prompt, image);

        if (!openPromptImage) {
            console.log("No image generated");
            return res.status(500).json({ error: "Failed to generate image from AI service" });
        }

        // Import the background removal utility
        const { removeBlackBackground } = require('./imageUtils');

        console.log("Removing background from generated image");
        const imageWithRemovedBackground = await removeBlackBackground(openPromptImage, nooutline);

        res.json({ openPromptImage: imageWithRemovedBackground });

    } catch (error) {
        console.error("Error in /petcutout endpoint:", error);

        // Check if it's an AI service error with specific details
        if (error.message && error.message.includes("AI service")) {
            return res.status(500).json({
                error: "AI service error",
                details: error.message,
                aiError: true
            });
        }

        // Check if it's an API key error
        if (error.message && error.message.includes("API_KEY")) {
            return res.status(500).json({
                error: "Configuration error",
                details: "API key not configured properly",
                configError: true
            });
        }

        // Check if it's an image format error
        if (error.message && error.message.includes("Invalid base64") || error.message && error.message.includes("Failed to remove background")) {
            return res.status(400).json({
                error: "Invalid image format",
                details: error.message,
                formatError: true
            });
        }

        // Generic error fallback
        return res.status(500).json({
            error: "Internal server error",
            details: error.message || "An unexpected error occurred"
        });
    }
});

const generateTryOnImage = async (modelDescription, garmentImage) => {
    if (!process.env.GEMINI_API_KEY) {
        throw new Error("API_KEY environment variable not set");
    }

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

    const garmentImagePart = await fileToGenerativePart(garmentImage);
    const textPart = {
        text: `The provided image is a piece of clothing. Create a new, photorealistic image of a person(s) wearing this clothing. The person(s) and scene should match this description: "${modelDescription}".`
    };

    try {
        console.log("Sending request to Gemini API...");
        const response = await ai.models.generateContent({
            model: 'nano-banana-pro-preview',
            contents: {
                parts: [garmentImagePart, textPart],
            },
            config: {
                responseModalities: [Modality.IMAGE, Modality.TEXT],
            },
        });

        console.log("Gemini API response received");

        // Find and return the first image part from the response
        if (response.candidates && response.candidates.length > 0) {
            const candidate = response.candidates[0];
            if (candidate.content && candidate.content.parts) {
                for (const part of candidate.content.parts) {
                    if (part.inlineData && part.inlineData.data) {
                        const base64ImageBytes = part.inlineData.data;
                        return `data:${part.inlineData.mimeType};base64,${base64ImageBytes}`;
                    }
                }
            }
        }

        // If no image part is found
        console.error("No image data found in response");
        console.log("Response structure:", JSON.stringify(response, null, 2));
        return null;
    } catch (error) {
        console.error("Error calling Gemini API:", error);
        throw new Error("The AI service failed to process the request.");
    }
};
const generateOpenPromptImage = async (prompt, garmentImage) => {
    if (!process.env.GEMINI_API_KEY) {
        throw new Error("API_KEY environment variable not set");
    }

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

    let garmentImagePart;
    try {
        garmentImagePart = await fileToGenerativePart(garmentImage);
    } catch (imageError) {
        console.error("Error processing image:", imageError);
        throw new Error(`Invalid image format: ${imageError.message}`);
    }

    const textPart = {
        text: prompt
    };

    try {
        console.log("Sending request to Gemini API...");
        const response = await ai.models.generateContent({
            model: 'nano-banana-pro-preview',
            contents: {
                parts: [garmentImagePart, textPart],
            },
            config: {
                responseModalities: [Modality.IMAGE, Modality.TEXT],
            },
        });

        console.log("Gemini API response received");

        // Check for API errors in the response
        if (response.promptFeedback && response.promptFeedback.blockReason) {
            console.error("Gemini API blocked the request:", response.promptFeedback.blockReason);
            throw new Error(`AI service blocked the request: ${response.promptFeedback.blockReason}`);
        }

        // Check if response has candidates
        if (!response.candidates || response.candidates.length === 0) {
            console.error("No candidates in Gemini response");
            console.log("Full response:", JSON.stringify(response, null, 2));
            throw new Error("AI service returned no results");
        }

        // Check for finish reason errors
        const candidate = response.candidates[0];
        if (candidate.finishReason && candidate.finishReason !== 'STOP') {
            console.error("Gemini API finished with reason:", candidate.finishReason);
            throw new Error(`AI service finished with reason: ${candidate.finishReason}`);
        }

        // Find and return the first image part from the response
        if (candidate.content && candidate.content.parts) {
            for (const part of candidate.content.parts) {
                if (part.inlineData && part.inlineData.data) {
                    const base64ImageBytes = part.inlineData.data;
                    console.log("Successfully generated image");
                    return `data:${part.inlineData.mimeType};base64,${base64ImageBytes}`;
                }
            }
        }

        // If no image part is found
        console.error("No image data found in response");
        console.log("Response structure:", JSON.stringify(response, null, 2));
        throw new Error("AI service did not generate an image");

    } catch (error) {
        console.error("Error calling Gemini API:", error);

        // Re-throw our custom errors
        if (error.message.includes("Invalid image format") ||
            error.message.includes("AI service blocked") ||
            error.message.includes("AI service finished") ||
            error.message.includes("AI service did not generate") ||
            error.message.includes("AI service returned no results")) {
            throw error;
        }

        // Handle specific Gemini API errors
        if (error.code) {
            switch (error.code) {
                case 400:
                    throw new Error(`AI service rejected the request: ${error.message || 'Bad request'}`);
                case 401:
                    throw new Error("AI service authentication failed - check API key");
                case 403:
                    throw new Error("AI service access forbidden - check API permissions");
                case 429:
                    throw new Error("AI service rate limit exceeded - please try again later");
                case 500:
                    throw new Error(`AI service internal error: ${error.message || 'Server error'}`);
                default:
                    throw new Error(`AI service error (${error.code}): ${error.message || 'Unknown error'}`);
            }
        }

        // Generic AI service error
        throw new Error(`The AI service failed to process the request: ${error.message || 'Unknown error'}`);
    }
};
// Basic root route for health check
app.get('/', (req, res) => {
    res.status(200).send('<html><body><h1>AI Image Server is Running</h1></body></html>');
});

// Start the server
app.listen(port, '0.0.0.0', () => {
    console.log(`AI Image Server listening at http://0.0.0.0:${port}`);
}); 