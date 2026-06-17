const express = require('express');
const https = require('https');
const path = require('path');
const { XMLParser } = require('fast-xml-parser');

const app = express();
const PORT = process.env.PORT || 3000;
const FEED_URL = 'https://docs.cloud.google.com/feeds/bigquery-release-notes.xml';

// Serve static files from the 'public' directory
app.use(express.static(path.join(__dirname, 'public')));

// Parse release content HTML by splitting it on <h3> tags
function parseReleaseContent(html, date, entryLink, indexBase) {
  if (!html) return [];
  
  // Regex to find <h3>...</h3> headers and grab everything until the next <h3> or end of string
  const regex = /<h3>(.*?)<\/h3>([\s\S]*?)(?=<h3>|$)/g;
  const updates = [];
  let match;
  let subIndex = 0;
  
  while ((match = regex.exec(html)) !== null) {
    const type = match[1].trim();
    const body = match[2].trim();
    
    // Extract plain text for tweeting and search
    let plainText = body
      .replace(/<[^>]+>/g, '') // Strip HTML tags
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/\s+/g, ' ')   // Normalize spaces
      .trim();

    updates.push({
      id: `update-${indexBase}-${subIndex}`,
      date: date,
      type: type,
      body: body,
      plainText: plainText,
      link: entryLink
    });
    subIndex++;
  }
  
  // Fallback if no <h3> tags were found (sometimes notes might not have <h3> headers)
  if (updates.length === 0 && html.trim()) {
    let plainText = html
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/\s+/g, ' ')
      .trim();

    updates.push({
      id: `update-${indexBase}-0`,
      date: date,
      type: 'Announcement', // default type
      body: html,
      plainText: plainText,
      link: entryLink
    });
  }
  
  return updates;
}

// Endpoint to fetch and parse the BigQuery release notes
app.get('/api/release-notes', (req, res) => {
  https.get(FEED_URL, (feedRes) => {
    let data = '';
    
    if (feedRes.statusCode !== 200) {
      return res.status(feedRes.statusCode).json({ 
        error: `Failed to fetch feed: HTTP ${feedRes.statusCode}` 
      });
    }

    feedRes.on('data', (chunk) => { data += chunk; });
    
    feedRes.on('end', () => {
      try {
        const parser = new XMLParser({
          ignoreAttributes: false,
          attributeNamePrefix: '@_'
        });
        const jsonObj = parser.parse(data);
        
        if (!jsonObj.feed || !jsonObj.feed.entry) {
          return res.json({ 
            title: "BigQuery - Release notes",
            updated: new Date().toISOString(),
            updates: [] 
          });
        }
        
        let entries = jsonObj.feed.entry;
        if (!Array.isArray(entries)) {
          entries = entries ? [entries] : [];
        }
        
        const allUpdates = [];
        entries.forEach((entry, entryIdx) => {
          const date = entry.title || 'Unknown Date';
          const updated = entry.updated || '';
          
          // Safely parse the alternate link
          let link = '';
          if (entry.link) {
            if (Array.isArray(entry.link)) {
              const altLink = entry.link.find(l => l['@_rel'] === 'alternate');
              link = altLink ? altLink['@_href'] : entry.link[0]['@_href'];
            } else {
              link = entry.link['@_href'] || '';
            }
          }
          
          // Safely parse content HTML
          const contentHtml = (typeof entry.content === 'object' && entry.content) 
            ? (entry.content['#text'] || '') 
            : (entry.content || '');
            
          const parsed = parseReleaseContent(contentHtml, date, link, entryIdx);
          
          // Inject raw date for sorting/metadata
          parsed.forEach(item => {
            item.rawDate = updated;
            allUpdates.push(item);
          });
        });
        
        res.json({
          title: jsonObj.feed.title || "BigQuery - Release notes",
          updated: jsonObj.feed.updated || new Date().toISOString(),
          updates: allUpdates
        });
      } catch (err) {
        console.error('Error parsing feed:', err);
        res.status(500).json({ error: 'Failed to parse release notes feed' });
      }
    });
  }).on('error', (err) => {
    console.error('Error fetching feed:', err);
    res.status(500).json({ error: 'Failed to fetch release notes feed from Google Cloud' });
  });
});

// Fallback to index.html for all other routes
app.get('/*splat', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
