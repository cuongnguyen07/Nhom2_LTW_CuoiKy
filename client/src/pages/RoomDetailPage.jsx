import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

const RoomDetailPage = ({ roomId, onBack }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const activeRoomId = roomId || id;

  const [room, setRoom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState({ type: '', text: '' });

  useEffect(() => {
    if (!activeRoomId) return;

    const fetchRoomDetail = async () => {
      try {
        setLoading(true);
        setError('');
        const response = await fetch(`/api/rooms/${activeRoomId}`);
        if (!response.ok) {
          throw new Error('Không thể tải thông tin chi tiết phòng');
        }
        const data = await response.json();
        setRoom(data);
      } catch (err) {
        setError(err.message || 'Đã xảy ra lỗi kết nối máy chủ');
      } finally {
        setLoading(false);
      }
    };

    fetchRoomDetail();
  }, [activeRoomId]);

  const handleBack = () => {
    if (onBack) onBack();
    else if (window.history.state?.idx > 0) navigate(-1);
    else navigate('/rooms', { replace: true });
  };

  const handleSubmitContact = async (e) => {
    e.preventDefault();
    setSubmitStatus({ type: '', text: '' });

    if (!fullName.trim() || !phone.trim()) {
      setSubmitStatus({ type: 'error', text: 'Vui lòng nhập đầy đủ họ tên và số điện thoại.' });
      return;
    }

    try {
      setSubmitting(true);
      const response = await fetch('/api/contacts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roomId: activeRoomId,
          fullName: fullName.trim(),
          phone: phone.trim(),
          message: message.trim(),
        }),
      });

      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.message || 'Gửi yêu cầu liên hệ thất bại');
      }

      setSubmitStatus({
        type: 'success',
        text: 'Đã gửi thông tin liên hệ thành công. Chủ trọ sẽ sớm phản hồi cho bạn.',
      });
      setFullName('');
      setPhone('');
      setMessage('');
    } catch (err) {
      setSubmitStatus({ type: 'error', text: err.message || 'Không thể gửi liên hệ lúc này' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main style={{ maxWidth: '840px', margin: '0 auto', padding: '24px 16px', color: '#111' }}>
      <button
        type="button"
        onClick={handleBack}
        style={{
          marginBottom: '16px',
          padding: '6px 14px',
          border: '1px solid #111',
          borderRadius: '4px',
          backgroundColor: '#fff',
          color: '#111',
          cursor: 'pointer',
        }}
      >
        Quay lại danh sách
      </button>

      {loading && <p>Đang tải thông tin phòng...</p>}
      {error && <p style={{ color: '#b00020' }}>{error}</p>}

      {!loading && !error && room && (
        <>
          <article
            style={{
              border: '1px solid #ddd',
              borderRadius: '8px',
              padding: '20px',
              marginBottom: '24px',
              backgroundColor: '#fff',
            }}
          >
            <h1 style={{ marginBottom: '12px' }}>{`Phòng ${room.roomNumber}`}</h1>
            {room.boardingHouseId?.name && (
              <p style={{ marginBottom: '8px' }}>
                <strong>Dãy trọ:</strong>{' '}
                {`${room.boardingHouseId.name}${room.boardingHouseId.address ? ` (${room.boardingHouseId.address})` : ''}`}
              </p>
            )}
            <p style={{ marginBottom: '8px' }}>
              <strong>Giá thuê:</strong> {`${room.price?.toLocaleString('vi-VN')} VNĐ/tháng`}
            </p>
            <p style={{ marginBottom: '8px' }}>
              <strong>Diện tích:</strong> {`${room.area} m²`}
            </p>
            <p style={{ marginBottom: '8px' }}>
              <strong>Điện / Nước / Dịch vụ:</strong>{' '}
              {`${room.electricityPrice?.toLocaleString('vi-VN')}đ/kWh · ${room.waterPrice?.toLocaleString('vi-VN')}đ/m³ · ${room.serviceFee?.toLocaleString('vi-VN')}đ/tháng`}
            </p>
            <p style={{ marginBottom: '8px' }}>
              <strong>Trạng thái:</strong> {room.status === 'Đang thuê' ? 'Đã có người thuê' : room.status}
            </p>
            {room.description && (
              <p style={{ marginTop: '12px', color: '#333' }}>
                <strong>Mô tả:</strong> {room.description}
              </p>
            )}
          </article>

          {room.status === 'Trống' ? (
            <section
              style={{
                border: '1px solid #ddd',
                borderRadius: '8px',
                padding: '20px',
                backgroundColor: '#fafafa',
              }}
            >
              <h2 style={{ marginBottom: '16px' }}>Gửi liên hệ thuê phòng</h2>

              <form onSubmit={handleSubmitContact} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <input
                  type="text"
                  placeholder="Họ và tên của bạn *"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  style={{ padding: '10px 12px', border: '1px solid #ccc', borderRadius: '4px' }}
                />

                <input
                  type="tel"
                  placeholder="Số điện thoại liên hệ *"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  style={{ padding: '10px 12px', border: '1px solid #ccc', borderRadius: '4px' }}
                />

                <textarea
                  rows="4"
                  placeholder="Lời nhắn cho chủ trọ (thời gian dự kiến chuyển vào, câu hỏi thêm...)"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  style={{ padding: '10px 12px', border: '1px solid #ccc', borderRadius: '4px', resize: 'vertical' }}
                />

                {submitStatus.text && (
                  <p style={{ color: submitStatus.type === 'error' ? '#b00020' : '#111', fontWeight: '500' }}>
                    {submitStatus.text}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  style={{
                    padding: '10px 18px',
                    border: '1px solid #111',
                    borderRadius: '4px',
                    backgroundColor: '#111',
                    color: '#fff',
                    cursor: submitting ? 'not-allowed' : 'pointer',
                    alignSelf: 'flex-start',
                  }}
                >
                  {submitting ? 'Đang gửi...' : 'Gửi thông tin liên hệ'}
                </button>
              </form>
            </section>
          ) : (
            <section
              style={{
                border: '1px solid #ddd',
                borderRadius: '8px',
                padding: '20px',
                backgroundColor: '#fafafa',
              }}
            >
              <h2 style={{ marginBottom: '8px' }}>Không thể gửi yêu cầu thuê</h2>
              <p>
                {room.status === 'Đang thuê'
                  ? 'Phòng đã có người thuê.'
                  : 'Phòng hiện không nhận yêu cầu thuê.'}
              </p>
            </section>
          )}
        </>
      )}
    </main>
  );
};

export default RoomDetailPage;
