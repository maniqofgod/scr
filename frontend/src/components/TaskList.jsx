import React from 'react';

const TaskList = ({ tasks, onCancel, onDelete }) => {
  const hasTasks = Object.keys(tasks).length > 0;

  return (
    <div className="card">
      <h3 style={cardTitleStyle}>Log Proses Scraping</h3>
      {!hasTasks ? (
        <p style={{color: 'rgba(255, 255, 255, 0.7)'}}>Belum ada tugas scraping yang berjalan.</p>
      ) : (
        <div style={listContainerStyle}>
          {Object.values(tasks).map((task) => {
            const progressPercent = typeof task.progress === 'object' ? task.progress.percentage : task.progress;
            const itemsFound = typeof task.progress === 'object' ? task.progress.itemsFound : null;

            return (
              <div key={task.id} style={taskItemStyle}>
                <div style={taskHeaderStyle}>
                  <span>Tugas: {task.id} (Aktor: {task.data.actorId})</span>
                  <span style={statusStyle(task.state)}>{task.state}</span>
                </div>
                
                <div style={progressContainerStyle}>
                  <div style={progressBarStyle(progressPercent)} />
                </div>
                <div style={{display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: 'rgba(255, 255, 255, 0.6)'}}>
                  <span>{progressPercent || 0}% Selesai</span>
                  {itemsFound !== null && (
                    <span>Item Ditemukan: {itemsFound}</span>
                  )}
                </div>

                {task.logs && task.logs.length > 0 && (
                  <pre style={logPreStyle}>
                    {task.logs.map(log => log.message).join('\n')}
                  </pre>
                )}

                {task.result && (
                  <div style={resultStyle}>
                    <strong>Hasil:</strong> File disimpan di {task.result.outputPath} dengan {task.result.itemCount} item.
                  </div>
                )}

                <div style={actionButtonsContainerStyle}>
                  {['active', 'waiting', 'running'].includes(task.state) && (
                    <button onClick={() => onCancel(task.id)} style={cancelButtonStyle}>
                      Batalkan
                    </button>
                  )}
                  {['completed', 'failed', 'cancelled'].includes(task.state) && (
                    <button onClick={() => onDelete(task.id)} style={deleteButtonStyle}>
                      Hapus
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

// Gaya
const cardTitleStyle = { margin: '0 0 16px 0', fontSize: '18px', fontWeight: 600, color: '#fff' };
const listContainerStyle = { display: 'flex', flexDirection: 'column', gap: '16px' };
const taskItemStyle = { padding: '16px', backgroundColor: 'rgba(0, 0, 0, 0.2)', borderRadius: '8px', border: '1px solid rgba(255, 255, 255, 0.1)' };
const taskHeaderStyle = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', color: 'rgba(255, 255, 255, 0.9)' };
const statusStyle = (state) => ({
    fontWeight: 'bold',
    padding: '4px 8px',
    borderRadius: '6px',
    color: '#fff',
    fontSize: '12px',
    background: 
        state === 'completed' ? 'rgba(82, 196, 26, 0.7)' :
        state === 'active' || state === 'running' ? 'rgba(24, 144, 255, 0.7)' :
        state === 'waiting' ? 'rgba(255, 255, 255, 0.4)' :
        state === 'failed' ? 'rgba(245, 34, 45, 0.7)' : 'rgba(250, 173, 20, 0.7)',
});
const progressContainerStyle = { width: '100%', backgroundColor: 'rgba(0, 0, 0, 0.3)', borderRadius: '4px', marginTop: '4px', marginBottom: '4px' };
const progressBarStyle = (progress) => ({ width: `${progress || 0}%`, height: '8px', background: 'linear-gradient(90deg, #646cff, #8e95ff)', borderRadius: '4px', transition: 'width 0.3s ease-in-out' });
const logPreStyle = { backgroundColor: 'rgba(0, 0, 0, 0.3)', border: '1px solid rgba(255, 255, 255, 0.1)', padding: '12px', borderRadius: '6px', maxHeight: '150px', overflowY: 'auto', whiteSpace: 'pre-wrap', wordWrap: 'break-word', marginTop: '12px', fontSize: '12px', color: 'rgba(255, 255, 255, 0.8)' };
const resultStyle = { marginTop: '12px', fontSize: '14px', fontWeight: 500, color: '#fff' };
const actionButtonsContainerStyle = { marginTop: '12px', display: 'flex', gap: '10px' };
const cancelButtonStyle = { padding: '6px 12px', border: '1px solid rgba(255, 173, 20, 0.7)', borderRadius: '6px', backgroundColor: 'rgba(255, 173, 20, 0.2)', color: '#fadb14', cursor: 'pointer' };
const deleteButtonStyle = { padding: '6px 12px', border: '1px solid rgba(255, 77, 79, 0.7)', borderRadius: '6px', backgroundColor: 'rgba(255, 77, 79, 0.2)', color: '#ff4d4f', cursor: 'pointer' };

export default TaskList;