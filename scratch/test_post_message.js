async function testPost() {
  const url = 'http://localhost:3000/api/chat/messages';
  const body = {
    conversationId: 'e6d0ef34-65d4-4b5d-a40e-431427aa445f',
    content: 'Testing schema sync',
    sender: 'user',
    viewOnce: false
  };

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body)
    });
    const status = res.status;
    const text = await res.text();
    console.log(`Response Status: ${status}`);
    console.log(`Response Text: ${text}`);
  } catch (err) {
    console.error("Fetch error:", err);
  }
}

testPost();
