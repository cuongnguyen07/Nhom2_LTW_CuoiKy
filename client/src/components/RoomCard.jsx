const RoomCard = ({ room, onViewDetail, onDelete, canDelete = false, deleting = false }) => {
  const { _id, roomNumber, price, area, status, boardingHouseId } = room;
  const isOccupied = status === 'Đang thuê';
  const displayStatus = isOccupied ? 'Đã có người thuê' : status || 'Trống';

  return (
    <article
      style={{
        border: '1px solid #ddd',
        borderRadius: '8px',
        padding: '16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
      }}
    >
      <h3>{`Phòng ${roomNumber}`}</h3>
      {boardingHouseId?.name && (
        <p style={{ color: '#555', fontSize: '14px' }}>
          {`${boardingHouseId.name}${boardingHouseId.address ? ` — ${boardingHouseId.address}` : ''}`}
        </p>
      )}
      <p>{`Giá thuê: ${price?.toLocaleString('vi-VN')} VNĐ/tháng`}</p>
      <p>{`Diện tích: ${area} m²`}</p>
      <p>{`Trạng thái: ${displayStatus}`}</p>

      {!isOccupied && (
        <button type="button" onClick={() => onViewDetail && onViewDetail(_id)}>
          Xem chi tiết
        </button>
      )}
      {canDelete && status === 'Trống' && (
        <button type="button" onClick={() => onDelete(room)} disabled={deleting}>
          {deleting ? 'Đang xóa...' : 'Xóa phòng'}
        </button>
      )}
    </article>
  );
};

export default RoomCard;
