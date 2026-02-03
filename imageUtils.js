const { PNG } = require('pngjs');

const removeBlackBackground = (base64Image, nooutline = false) => {
    return new Promise((resolve, reject) => {
      try {
        // Extract base64 data
        const match = base64Image.match(/^data:(image\/\w+);base64,(.*)$/);
        if (!match) {
          throw new Error('Invalid base64 image data format. Expected "data:image/...;base64,..."');
        }
        const mimeType = match[1];
        const base64Data = match[2];

        // Decode base64 to buffer and parse PNG
        const imageBuffer = Buffer.from(base64Data, 'base64');
        const png = PNG.sync.read(imageBuffer);
        const data = png.data;
        const width = png.width;
        const height = png.height;
  
        // Pass 1: Flood fill to remove the main black background
        const pixelStack = [];
        const visited = new Uint8Array(width * height);
        const tolerance = 20;
        const whiteTolerance = 250;

        let isColorMatch = null;

        if (nooutline) {
          //white background
            isColorMatch = (index) => {
                return data[index] >= whiteTolerance && 
                       data[index + 1] >= whiteTolerance && 
                       data[index + 2] >= whiteTolerance && 
                       data[index + 3] > 0; // Not already transparent
            };
        } else {
            //black background
            isColorMatch = (index) => {
                return data[index] <= tolerance && 
                       data[index + 1] <= tolerance && 
                       data[index + 2] <= tolerance && 
                       data[index + 3] > 0; // Not already transparent
            };
        }
        

        // Start flood fill from all corners to handle edge cases
        const startPoints = [
            [0, 0], [width - 1, 0], [0, height - 1], [width - 1, height - 1]
        ];

        startPoints.forEach(([startX, startY]) => {
            const startIndex = startY * width + startX;
            if (visited[startIndex] === 0 && isColorMatch(startIndex * 4)) {
                pixelStack.push([startX, startY]);
                visited[startIndex] = 1;
            }
        });
  
        while (pixelStack.length > 0) {
          const [x, y] = pixelStack.pop();
          const pixelIndex = (y * width + x) * 4;
  
          // Set pixel to transparent
          data[pixelIndex + 3] = 0;
  
          const neighbors = [
            [x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]
          ];
  
          for (const [nx, ny] of neighbors) {
            if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
              const neighborIndex = ny * width + nx;
              if (visited[neighborIndex] === 0) {
                visited[neighborIndex] = 1;
                if (isColorMatch(neighborIndex * 4)) {
                  pixelStack.push([nx, ny]);
                }
              }
            }
          }
        }
  
        // Passes 2 & 3: Create a soft, anti-aliased 2px white border
        const pixelsToChange = new Map();
        const border1pxIndices = new Set();

        // Find pixels 1px from transparency
        for (let y = 0; y < height; y++) {
          for (let x = 0; x < width; x++) {
            const index = (y * width + x) * 4;
            if (data[index + 3] === 0) continue; // Skip transparent pixels

            let hasTransparentNeighbor = false;
            for (let ny = -1; ny <= 1; ny++) {
              for (let nx = -1; nx <= 1; nx++) {
                if (nx === 0 && ny === 0) continue;
                const cx = x + nx;
                const cy = y + ny;
                if (cx >= 0 && cx < width && cy >= 0 && cy < height) {
                  const neighborIndex = (cy * width + cx) * 4;
                  if (data[neighborIndex + 3] === 0) {
                    hasTransparentNeighbor = true;
                    break;
                  }
                }
              }
              if (hasTransparentNeighbor) break;
            }

            if (hasTransparentNeighbor && !nooutline) {
              // This is a "1px away" pixel. Mark it for semi-transparent white.
              pixelsToChange.set(index, { r: 255, g: 255, b: 255, a: 128 });
              border1pxIndices.add(index);
            }
          }
        }

        // Find pixels 2px from transparency (i.e., next to 1px pixels)
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const index = (y * width + x) * 4;
                // Skip transparent pixels and pixels already marked as 1px away
                if (data[index + 3] === 0 || border1pxIndices.has(index)) continue;

                let has1pxNeighbor = false;
                for (let ny = -1; ny <= 1; ny++) {
                    for (let nx = -1; nx <= 1; nx++) {
                        if (nx === 0 && ny === 0) continue;
                        const cx = x + nx;
                        const cy = y + ny;
                        if (cx >= 0 && cx < width && cy >= 0 && cy < height) {
                            const neighborIndex = (cy * width + cx) * 4;
                            if (border1pxIndices.has(neighborIndex)) {
                                has1pxNeighbor = true;
                                break;
                            }
                        }
                    }
                    if (has1pxNeighbor) break;
                }

                if (has1pxNeighbor && !nooutline) {
                    // This is a "2px away" pixel. Mark it for solid white.
                    
                        pixelsToChange.set(index, { r: 255, g: 255, b: 255, a: 255 });
                    
                }
            }
        }

        // Apply all the collected changes
        for (const [index, color] of pixelsToChange.entries()) {
            data[index] = color.r;
            data[index + 1] = color.g;
            data[index + 2] = color.b;
            data[index + 3] = color.a;
        }

        // Write the modified PNG back to buffer
        const outputBuffer = PNG.sync.write(png);
        const outputBase64 = outputBuffer.toString('base64');
        resolve(`data:${mimeType};base64,${outputBase64}`);
      } catch (err) {
        reject(err);
      }
    });
};

module.exports = {
    removeBlackBackground
};

