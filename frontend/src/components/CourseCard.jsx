import React from 'react';

const CourseCard = ({ course, role }) => {
  const {
    name,
    description,
    startDate,
    isFree,
    price,
    picture,
    instructor,
    enrolledStudents,
  } = course;

  const formattedDate = new Date(startDate).toLocaleDateString();

  return (
    <div style={styles.card}>
      <img
        src={picture || 'https://via.placeholder.com/150'}
        alt="Course"
        style={styles.image}
      />
      <div style={styles.content}>
        <h2>{name}</h2>
        <p>{description}</p>
        <p><strong>Start Date:</strong> {formattedDate}</p>
        <p><strong>{isFree ? 'Free' : `$${price}`}</strong></p>
        {role === 'student' && instructor && (
          <p><strong>Instructor:</strong> {instructor.name} {instructor.surname}</p>
        )}
        {role === 'teacher' && (
          <p><strong>Enrolled Students:</strong> {enrolledStudents?.length || 0}</p>
        )}
      </div>
    </div>
  );
};

const styles = {
  card: {
    border: '1px solid #ccc',
    borderRadius: 10,
    display: 'flex',
    marginBottom: 20,
    overflow: 'hidden',
    boxShadow: '0 2px 6px rgba(0,0,0,0.1)',
  },
  image: {
    width: 150,
    height: 150,
    objectFit: 'cover',
  },
  content: {
    padding: 16,
  },
};

export default CourseCard;
