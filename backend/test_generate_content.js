const axios = require('axios');

async function testGenerateContent() {
  try {
    const response = await axios.post('http://localhost:3055/api/admin/generate-content', {
      originalTitle: "自制惊喜蛋糕盒子✨快给闺蜜和男/女朋友一个大大的surprise吧！弹跳机关手工礼物diy教程🎁#手工diy   #惊喜  #生日礼物 #礼 物 #创意礼物"
    }, {
      headers: {
        'Content-Type': 'application/json',
        // Add auth header if needed
      },
      timeout: 30000
    });

    console.log('✅ Generate content success:');
    console.log('Title:', response.data.content.title);
    console.log('Description:', response.data.content.description);
    console.log('Tags:', response.data.content.tags);
    console.log('Hashtags:', response.data.content.hashtags);

  } catch (error) {
    console.log('❌ Generate content failed:', error.response?.data || error.message);
  }
}

testGenerateContent();