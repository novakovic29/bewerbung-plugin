function makeTimestamp(date) {
  const pad = (value) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}-${pad(date.getMinutes())}-${pad(date.getSeconds())}`;
}

// Helper function to create a zip file with additional files
async function createZipArchive(mainContent, mainFileName, additionalFiles, zipFileName) {
  try {
    // Create a new ZIP file
    const zip = new JSZip();
    
    // Add the main file
    zip.file(mainFileName, mainContent);
    
    // Add additional files
    if (additionalFiles && additionalFiles.length > 0) {
      for (const file of additionalFiles) {
        // Create a folder for additional files if needed
        zip.file(file.name, new Uint8Array(file.content));
      }
    }
    
    // Generate the ZIP file
    const zipBlob = await zip.generateAsync({type:"blob"});
    return zipBlob;
  } catch (error) {
    console.error("Error creating ZIP archive:", error);
    throw new Error("Fehler beim Erstellen des ZIP-Archivs: " + error.message);
  }
}

async function savePageAsTempFile(tabId, additionalFiles = []) {
  // Get the main document HTML
  const mainResults = await browser.tabs.executeScript(tabId, {
    code: "document.documentElement ? document.documentElement.outerHTML : ''"
  });
  const mainHtml = mainResults && mainResults.length ? mainResults[0] : "";
  if (!mainHtml) {
    throw new Error("Der Inhalt der Webseite konnte nicht gelesen werden.");
  }

  // Get iframe contents
  const iframeContents = await browser.tabs.executeScript(tabId, {
    code: `
      (function() {
        try {
          const iframes = Array.from(document.querySelectorAll('iframe'));
          const contents = [];
          for (let i = 0; i < iframes.length; i++) {
            try {
              if (iframes[i].contentDocument) {
                contents.push({
                  index: i,
                  src: iframes[i].src || '',
                  content: iframes[i].contentDocument.documentElement.outerHTML
                });
              }
            } catch (e) {
              // Cross-origin iframe, skip
              contents.push({
                index: i,
                src: iframes[i].src || '',
                content: '<!-- Cross-origin iframe content not accessible -->'
              });
            }
          }
          return contents;
        } catch (e) {
          return [];
        }
      })()
    `
  });

  // Combine main HTML with iframe contents
  let combinedHtml = mainHtml;
  if (iframeContents && iframeContents.length && iframeContents[0].length > 0) {
    const iframes = iframeContents[0];
    // Add comments to mark iframe content in the HTML
    for (const iframe of iframes) {
      combinedHtml += `<!-- IFRAME_CONTENT_START_${iframe.index} -->
<!-- Source: ${iframe.src} -->
${iframe.content}
<!-- IFRAME_CONTENT_END_${iframe.index} -->`;
    }
  }

  const tab = await browser.tabs.get(tabId);
  let safeTitle = String((tab && tab.title) || "webseite")
    .replace(/[\\/:*?\"<>|\u0000-\u001f]/g, "_")
    .replace(/[. ]+$/g, "")
    .trim();
  if (!safeTitle || /^_+$/.test(safeTitle)) safeTitle = "webseite";

  const mainFileName = `webseite_${safeTitle}_${makeTimestamp(new Date())}.html`;
  
  // If additional files are provided, create a zip archive
  if (additionalFiles && additionalFiles.length > 0) {
    const zipFileName = `webseite_mit_dateien_${safeTitle}_${makeTimestamp(new Date())}.zip`;
    
    try {
      // Create ZIP archive with all files
      const zipBlob = await createZipArchive(combinedHtml, mainFileName, additionalFiles, zipFileName);
      
      // Save the ZIP file
      const objectUrl = URL.createObjectURL(zipBlob);
      try {
        await browser.downloads.download({
          url: objectUrl,
          filename: zipFileName,
          saveAs: false,
          conflictAction: "uniquify"
        });
      } finally {
        setTimeout(() => URL.revokeObjectURL(objectUrl), 10000);
      }
      
      return zipFileName;
    } catch (error) {
      // Fallback: save files individually if ZIP creation fails
      console.warn("ZIP creation failed, saving files individually:", error);
      
      // Save the main HTML file first
      const blob = new Blob([combinedHtml], { type: "text/html" });
      const objectUrl = URL.createObjectURL(blob);
      try {
        await browser.downloads.download({
          url: objectUrl,
          filename: mainFileName,
          saveAs: false,
          conflictAction: "uniquify"
        });
      } finally {
        setTimeout(() => URL.revokeObjectURL(objectUrl), 10000);
      }
      
      // Save additional files
      for (const file of additionalFiles) {
        try {
          const fileBlob = new Blob([new Uint8Array(file.content)], { type: file.type || "application/octet-stream" });
          const fileObjectUrl = URL.createObjectURL(fileBlob);
          await browser.downloads.download({
            url: fileObjectUrl,
            filename: file.name,
            saveAs: false,
            conflictAction: "uniquify"
          });
          setTimeout(() => URL.revokeObjectURL(fileObjectUrl), 10000);
        } catch (e) {
          console.warn("Could not save additional file:", file.name, e);
        }
      }
      
      return mainFileName + " und " + additionalFiles.length + " zusätzliche Datei(en)";
    }
  } else {
    // Save only the HTML file
    const blob = new Blob([combinedHtml], { type: "text/html" });
    const objectUrl = URL.createObjectURL(blob);
    try {
      await browser.downloads.download({
        url: objectUrl,
        filename: mainFileName,
        saveAs: false,
        conflictAction: "uniquify"
      });
    } finally {
      setTimeout(() => URL.revokeObjectURL(objectUrl), 10000);
    }
    return mainFileName;
  }
}

async function savePageAsMarkdown(tabId, additionalFiles = []) {
  // Get the main document HTML
  const mainResults = await browser.tabs.executeScript(tabId, {
    code: "document.documentElement ? document.documentElement.outerHTML : ''"
  });
  const mainHtml = mainResults && mainResults.length ? mainResults[0] : "";
  if (!mainHtml) {
    throw new Error("Der Inhalt der Webseite konnte nicht gelesen werden.");
  }

  // Get iframe contents
  const iframeContents = await browser.tabs.executeScript(tabId, {
    code: `
      (function() {
        try {
          const iframes = Array.from(document.querySelectorAll('iframe'));
          const contents = [];
          for (let i = 0; i < iframes.length; i++) {
            try {
              if (iframes[i].contentDocument) {
                contents.push({
                  index: i,
                  src: iframes[i].src || '',
                  content: iframes[i].contentDocument.documentElement.outerHTML
                });
              }
            } catch (e) {
              // Cross-origin iframe, skip
              contents.push({
                index: i,
                src: iframes[i].src || '',
                content: '<!-- Cross-origin iframe content not accessible -->'
              });
            }
          }
          return contents;
        } catch (e) {
          return [];
        }
      })()
    `
  });

  // Combine main HTML with iframe contents for Markdown conversion
  let combinedHtml = mainHtml;
  if (iframeContents && iframeContents.length && iframeContents[0].length > 0) {
    const iframes = iframeContents[0];
    // Add iframe content to the HTML for conversion
    for (const iframe of iframes) {
      combinedHtml += `<div><!-- IFrame ${iframe.index} Content (Source: ${iframe.src}) -->${iframe.content}</div>`;
    }
  }

  const tab = await browser.tabs.get(tabId);
  let safeTitle = String((tab && tab.title) || "webseite")
    .replace(/[\\/:*?\"<>|\u0000-\u001f]/g, "_")
    .replace(/[. ]+$/g, "")
    .trim();
  if (!safeTitle || /^_+$/.test(safeTitle)) safeTitle = "webseite";

  // Convert HTML to Markdown (basic conversion)
  const markdown = convertHtmlToMarkdown(combinedHtml);
  
  const mainFileName = `webseite_${safeTitle}_${makeTimestamp(new Date())}.md`;
  
  // If additional files are provided, create a zip archive
  if (additionalFiles && additionalFiles.length > 0) {
    const zipFileName = `webseite_mit_dateien_${safeTitle}_${makeTimestamp(new Date())}.zip`;
    
    try {
      // Create ZIP archive with all files
      const zipBlob = await createZipArchive(markdown, mainFileName, additionalFiles, zipFileName);
      
      // Save the ZIP file
      const objectUrl = URL.createObjectURL(zipBlob);
      try {
        await browser.downloads.download({
          url: objectUrl,
          filename: zipFileName,
          saveAs: false,
          conflictAction: "uniquify"
        });
      } finally {
        setTimeout(() => URL.revokeObjectURL(objectUrl), 10000);
      }
      
      return zipFileName;
    } catch (error) {
      // Fallback: save files individually if ZIP creation fails
      console.warn("ZIP creation failed, saving files individually:", error);
      
      // Save the Markdown file first
      const blob = new Blob([markdown], { type: "text/markdown" });
      const objectUrl = URL.createObjectURL(blob);
      try {
        await browser.downloads.download({
          url: objectUrl,
          filename: mainFileName,
          saveAs: false,
          conflictAction: "uniquify"
        });
      } finally {
        setTimeout(() => URL.revokeObjectURL(objectUrl), 10000);
      }
      
      // Save additional files
      for (const file of additionalFiles) {
        try {
          const fileBlob = new Blob([new Uint8Array(file.content)], { type: file.type || "application/octet-stream" });
          const fileObjectUrl = URL.createObjectURL(fileBlob);
          await browser.downloads.download({
            url: fileObjectUrl,
            filename: file.name,
            saveAs: false,
            conflictAction: "uniquify"
          });
          setTimeout(() => URL.revokeObjectURL(fileObjectUrl), 10000);
        } catch (e) {
          console.warn("Could not save additional file:", file.name, e);
        }
      }
      
      return mainFileName + " und " + additionalFiles.length + " zusätzliche Datei(en)";
    }
  } else {
    // Save only the Markdown file
    const blob = new Blob([markdown], { type: "text/markdown" });
    const objectUrl = URL.createObjectURL(blob);
    try {
      await browser.downloads.download({
        url: objectUrl,
        filename: mainFileName,
        saveAs: false,
        conflictAction: "uniquify"
      });
    } finally {
      setTimeout(() => URL.revokeObjectURL(objectUrl), 10000);
    }
    return mainFileName;
  }
}

async function savePageAsPdf(tabId, additionalFiles = []) {
  const tab = await browser.tabs.get(tabId);
  let safeTitle = String((tab && tab.title) || "webseite")
    .replace(/[\\/:*?\"<>|\u0000-\u001f]/g, "_")
    .replace(/[. ]+$/g, "")
    .trim();
  if (!safeTitle || /^_+$/.test(safeTitle)) safeTitle = "webseite";

  const mainFileName = `webseite_${safeTitle}_${makeTimestamp(new Date())}.pdf`;
  
  // Use the browser's print to PDF functionality
  try {
    // The PageSettings object only accepts specific properties related to page formatting
    const status = await browser.tabs.saveAsPDF({
      toFileName: mainFileName
      // Removed invalid properties like silentMode
    });
    
    // Check the status returned by the saveAsPDF API
    if (status === "saved" || status === "replaced") {
      // If additional files are provided, save them as well
      if (additionalFiles && additionalFiles.length > 0) {
        // Create a ZIP file with the PDF and additional files
        const zipFileName = `webseite_mit_dateien_${safeTitle}_${makeTimestamp(new Date())}.zip`;
        
        try {
          // We need to get the PDF content somehow, but since saveAsPDF opens a dialog,
          // we'll save the additional files separately and mention the PDF was saved
          // Save additional files
          for (const file of additionalFiles) {
            try {
              const fileBlob = new Blob([new Uint8Array(file.content)], { type: file.type || "application/octet-stream" });
              const fileObjectUrl = URL.createObjectURL(fileBlob);
              await browser.downloads.download({
                url: fileObjectUrl,
                filename: file.name,
                saveAs: false,
                conflictAction: "uniquify"
              });
              setTimeout(() => URL.revokeObjectURL(fileObjectUrl), 10000);
            } catch (e) {
              console.warn("Could not save additional file:", file.name, e);
            }
          }
          
          return mainFileName + " und " + additionalFiles.length + " zusätzliche Datei(en) wurden gespeichert";
        } catch (error) {
          // Save additional files individually
          for (const file of additionalFiles) {
            try {
              const fileBlob = new Blob([new Uint8Array(file.content)], { type: file.type || "application/octet-stream" });
              const fileObjectUrl = URL.createObjectURL(fileBlob);
              await browser.downloads.download({
                url: fileObjectUrl,
                filename: file.name,
                saveAs: false,
                conflictAction: "uniquify"
              });
              setTimeout(() => URL.revokeObjectURL(fileObjectUrl), 10000);
            } catch (e) {
              console.warn("Could not save additional file:", file.name, e);
            }
          }
          
          return mainFileName + " und " + additionalFiles.length + " zusätzliche Datei(en)";
        }
      }
      return mainFileName;
    } else if (status === "canceled") {
      throw new Error("PDF-Speicherung wurde vom Benutzer abgebrochen.");
    } else if (status === "not_saved" || status === "not_replaced") {
      throw new Error("PDF-Speicherung wurde nicht durchgeführt.");
    } else {
      throw new Error("PDF-Speicherung fehlgeschlagen mit Status: " + status);
    }
  } catch (error) {
    // Handle case where the API itself throws an error
    throw new Error("PDF-Speicherung wird von diesem Browser nicht unterstützt oder ist fehlgeschlagen: " + (error.message || String(error)));
  }
}

// Basic HTML to Markdown conversion function
function convertHtmlToMarkdown(html) {
  // Create a temporary DOM element to parse HTML
  const tempDiv = document.createElement('div');
  tempDiv.innerHTML = html;
  
  // Extract title
  const title = tempDiv.querySelector('title') ? tempDiv.querySelector('title').textContent : '';
  
  // Extract main content (try common content selectors)
  const contentSelectors = ['main', 'article', '.content', '#content', '.post', '.entry', 'body'];
  let contentElement = null;
  
  for (const selector of contentSelectors) {
    contentElement = tempDiv.querySelector(selector);
    if (contentElement) break;
  }
  
  // If no specific content container found, use body
  if (!contentElement) {
    contentElement = tempDiv.querySelector('body') || tempDiv;
  }
  
  // Convert basic HTML elements to Markdown
  let markdown = '';
  
  // Add title as H1
  if (title) {
    markdown += `# ${title}\n\n`;
  }
  
  // Process content
  const walker = document.createTreeWalker(
    contentElement,
    NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
    null,
    false
  );
  
  let currentNode = walker.firstChild();
  let listLevel = 0;
  let inCodeBlock = false;
  
  while (currentNode) {
    if (currentNode.nodeType === Node.ELEMENT_NODE) {
      const tagName = currentNode.tagName.toLowerCase();
      
      switch (tagName) {
        case 'h1':
        case 'h2':
        case 'h3':
        case 'h4':
        case 'h5':
        case 'h6':
          markdown += `\n${'#'.repeat(parseInt(tagName[1]))} ${currentNode.textContent.trim()}\n\n`;
          break;
          
        case 'p':
          markdown += `${currentNode.textContent.trim()}\n\n`;
          break;
          
        case 'br':
          markdown += '\n';
          break;
          
        case 'strong':
        case 'b':
          markdown += `**${currentNode.textContent}**`;
          break;
          
        case 'em':
        case 'i':
          markdown += `*${currentNode.textContent}*`;
          break;
          
        case 'a':
          if (currentNode.href && currentNode.textContent) {
            markdown += `[${currentNode.textContent}](${currentNode.href})`;
          } else {
            markdown += currentNode.textContent;
          }
          break;
          
        case 'ul':
        case 'ol':
          listLevel++;
          break;
          
        case 'li':
          const prefix = tagName === 'ol' ? '1. ' : '- ';
          markdown += `${'  '.repeat(listLevel-1)}${prefix}${currentNode.textContent.trim()}\n`;
          break;
          
        case 'blockquote':
          markdown += `> ${currentNode.textContent.trim()}\n\n`;
          break;
          
        case 'code':
          if (!inCodeBlock) {
            markdown += `\`${currentNode.textContent}\``;
          } else {
            markdown += currentNode.textContent;
          }
          break;
          
        case 'pre':
          markdown += `\n\`\`\`\n${currentNode.textContent}\n\`\`\`\n\n`;
          break;
          
        // Handle iframe-related content markers
        case 'div':
          // Check if this div contains iframe content markers
          if (currentNode.textContent.includes('IFrame') && currentNode.textContent.includes('Content')) {
            const commentText = currentNode.textContent.match(/<!-- IFrame (\d+) Content \(Source: ([^)]+)\) -->/);
            if (commentText) {
              markdown += `\n---\n**IFrame Content** (Source: ${commentText[2]})\n\n`;
            }
          }
          // Continue processing child nodes
          break;
      }
    } else if (currentNode.nodeType === Node.TEXT_NODE && currentNode.textContent.trim()) {
      // Skip iframe marker comments in text
      if (!currentNode.textContent.includes('IFRAME_CONTENT_START') && 
          !currentNode.textContent.includes('IFRAME_CONTENT_END')) {
        markdown += currentNode.textContent;
      }
    }
    
    currentNode = walker.nextSibling();
  }
  
  // Clean up extra whitespace
  markdown = markdown.replace(/\n{3,}/g, '\n\n');
  
  return markdown.trim();
}

browser.runtime.onMessage.addListener((message) => {
  if (!message || !message.action) return undefined;
  
  if (message.action === "savePage") {
    return savePageAsTempFile(message.tabId, message.additionalFiles || [])
      .then((filename) => ({ success: true, filename }))
      .catch((error) => ({
        success: false,
        error: error && error.message ? error.message : String(error)
      }));
  } else if (message.action === "saveMarkdown") {
    return savePageAsMarkdown(message.tabId, message.additionalFiles || [])
      .then((filename) => ({ success: true, filename }))
      .catch((error) => ({
        success: false,
        error: error && error.message ? error.message : String(error)
      }));
  } else if (message.action === "savePdf") {
    return savePageAsPdf(message.tabId, message.additionalFiles || [])
      .then((filename) => ({ success: true, filename }))
      .catch((error) => ({
        success: false,
        error: error && error.message ? error.message : String(error)
      }));
  }
});
