const fetch = require('node-fetch');

// --- Configuration ---
//const SERVER_URL = 'https://proxy.skyouai.us/generatelogo';
const SERVER_URL = 'http://localhost:3001/generatelogo';

// Define the test cases. You can add more or modify these.
const testCases = [
    {
        teamName: "Atomic Atoms",
        sport: "baseball",
        style: "traditional" // A lettering-only style
    },
    {
        teamName: "Cosmic Comets",
        sport: "basketball",
        style: "modernGraphic" // A graphic style
    },
    {
        teamName: "Vintage Voyagers",
        sport: "hockey",
        style: "vintage" // Another lettering-only style
    },
    {
        teamName: "Stealth Strikers",
        sport: "soccer",
        style: "simpleGraphic" // Another graphic style
    }
];


// Function to run a single test
const runTest = async (testData, index) => {
    console.log(`\n--- Running Test Case #${index + 1} ---`);
    console.log(`Team: "${testData.teamName}", Style: "${testData.style}", Sport: "${testData.sport}"`);

    try {
        const response = await fetch(SERVER_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(testData),
        });

        const responseData = await response.json();

        if (!response.ok) {
            console.error(`Error: Server responded with status ${response.status}`);
            console.error('Response Body:', responseData);
            return;
        }

        console.log('✅ Success! Server responded with:');
        console.log({
            success: responseData.success,
            pngPath: `http://localhost:3001${responseData.image}`,
            svgPath: `http://localhost:3001${responseData.svg}`
        });

    } catch (error) {
        console.error('❌ Failed to send request or parse response:', error.message);
        if (error.code === 'ECONNREFUSED') {
            console.error('Hint: Is the server running? Make sure to run "npm run dev" or "npm start" in another terminal.');
        }
    }
};

// Main function to execute all tests
const main = async () => {
    console.log("Starting logo generation tests...");
    for (let i = 0; i < testCases.length; i++) {
        await runTest(testCases[i], i);
    }
    console.log("\n--- All tests completed. ---");
};

main();
