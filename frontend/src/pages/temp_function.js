  const generateContentWithGemini = async () => {
    const originalTitle = uploadForm.title || selectedJsonData?.title;

    if (!originalTitle) {
      alert('Judul video diperlukan untuk generate content!');
      return;
    }

    setGeneratingContent(true);

    try {
      const response = await axios.post('/admin/generate-content', {
        originalTitle: originalTitle,
        contentType: 'youtube'
      });

      if (response.data.success) {
        const generatedContent = response.data.content;

        // Update form dengan content yang di-generate
        setUploadForm(prev => ({
          ...prev,
          title: generatedContent.title || prev.title,
          description: generatedContent.description || prev.description,
          tags: generatedContent.tags || prev.tags
        }));

        // Tambahkan hashtags ke description jika belum ada
        if (generatedContent.hashtags && !uploadForm.description.includes('#')) {
          setUploadForm(prev => ({
            ...prev,
            description: prev.description + '\n\n' + generatedContent.hashtags
          }));
        }

        setMessage('Konten berhasil di-generate menggunakan Gemini AI!');
      } else {
        setMessage('Gagal generate konten: ' + (response.data.message || 'Unknown error'));
      }
    } catch (error) {
      console.error('Error generating content:', error);
      setMessage('Gagal generate konten: ' + (error.response?.data?.message || error.message));
    } finally {
      setGeneratingContent(false);
    }
  };