import { VideoIcon } from './Icons';
import {
  formatDateDDMMYYYY,
  STATUS_COLOUR_MAP,
} from '../utils/appointmentDisplay';

export default function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
  onViewDetails,
}) {
  const badgeStyle = STATUS_COLOUR_MAP[status] || STATUS_COLOUR_MAP.booked;

  return (
    <article className="appointment-card fade-in">
      <div className="appointment-card-header">
        <div>
          <span className="appointment-no">{appointmentNo}</span>
          <h3 className="appointment-doctor">{doctorName}</h3>
        </div>
        <div className="appointment-badges">
          {visitType === 'video' && (
            <span className="video-tag">
              <VideoIcon size={12} />
              <span>VIDEO</span>
            </span>
          )}
          <span className="status-pill" style={badgeStyle}>
            {status}
          </span>
        </div>
      </div>

      <dl className="appointment-schedule">
        <div>
          <dt>Date</dt>
          <dd>{formatDateDDMMYYYY(date)}</dd>
        </div>
        <div>
          <dt>Time Slot</dt>
          <dd>{timeSlot}</dd>
        </div>
        <div>
          <dt>Visit Type</dt>
          <dd>{visitType}</dd>
        </div>
      </dl>

      <footer className="appointment-footer">
        <div>
          <span className="appointment-fee-label">Consultation Fee</span>
          <span className="appointment-fee-value">₹{fee}</span>
        </div>

        <div className="appointment-footer-actions">
          {onViewDetails && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => onViewDetails(appointmentNo)}
            >
              Details
            </button>
          )}
          {status === 'booked' && (
            <button
              type="button"
              className="btn btn-danger-outline btn-sm"
              onClick={() => onCancel(appointmentNo)}
            >
              Cancel
            </button>
          )}
        </div>
      </footer>
    </article>
  );
}
