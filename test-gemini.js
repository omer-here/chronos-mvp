const { GoogleGenerativeAI } = require("@google/generative-ai");

async function test() {
    const genAI = new GoogleGenerativeAI(process.env.GOOGLE_GENERATIVE_AI_API_KEY);

    try {
        // This is from the old SDK, let's see if it works
        const models = await genAI.getGenerativeModel({ model: "gemini-pro" }).listModels();
        console.log("Models:", models);
    } catch (e) {
        console.error("Failed:", e.message);
    }
}

test();
