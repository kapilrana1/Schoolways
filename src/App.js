// Migrated from index.html and script.js

import React, { useState } from 'react';
import JSZip from 'jszip';
import { io } from 'socket.io-client';
import './App.css';

const imageExtensions = ['jpg', 'jpeg', 'png', 'pdf'];
const certificatesPath = './certificates/';

function App() {
  const [schoolTotals, setSchoolTotals] = useState({});
  const [totalsLoading, setTotalsLoading] = useState(false);
  const [totalModalOpen, setTotalModalOpen] = useState(false);
  const [csvModalOpen, setCsvModalOpen] = useState(false);
  const [csvSchool, setCsvSchool] = useState('');
  const [csvLoading, setCsvLoading] = useState(false);
  const [csvPassword, setCsvPassword] = useState('');
  const [csvPasswordError, setCsvPasswordError] = useState('');
  // Teacher CSV download logic
  const openCsvModal = () => {
    setCsvSchool('');
    setCsvPassword('');
    setCsvPasswordError('');
    setCsvModalOpen(true);
    setCsvLoading(false);
  };

  const handleCsvSchoolSelect = e => {
    setCsvSchool(e.target.value);
    setCsvPassword('');
    setCsvPasswordError('');
  };

  const handleTeacherCSVDownload = async () => {
    if (!csvSchool) {
      showNotification('Please select a school for CSV download.', 'error');
      return;
    }
    setCsvPasswordError('');
    if (csvPassword !== SCHOOL_PASSWORDS[csvSchool]) {
      setCsvPasswordError('Incorrect password!');
      return;
    }
    setCsvLoading(true);
    try {
      const apiBase = 'http://localhost:4000';
      const res = await fetch(`${apiBase}/api/certificates-index`);
      const index = await res.json();
      const files = index[csvSchool] || [];
      // Parse files into rows: School,Class,Section,Student,File
      const rows = [['School','Class','Section','Student','File']];
      files.forEach(filePath => {
        // filePath: certificates/School/Class_X/Section_Y/StudentName.jpg
        const parts = filePath.split('/');
        if (parts.length >= 5) {
          const school = parts[1];
          const className = parts[2];
          const section = parts[3];
          const student = parts[4].replace(/\.(jpg|jpeg|png|pdf)$/i, '');
          rows.push([school,className,section,student,parts[4]]);
        }
      });
      // Convert to CSV string
      const csvContent = rows.map(r => r.join(',')).join('\r\n');
      // Download CSV
      const blob = new Blob([csvContent], { type: 'text/csv' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `${csvSchool}_certificates.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showNotification('Teacher CSV downloaded!', 'success');
      setCsvModalOpen(false);
      setCsvSchool('');
      setCsvPassword('');
    } catch {
      showNotification('Could not generate CSV.', 'error');
    }
    setCsvLoading(false);
  };
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [selectedSchool, setSelectedSchool] = useState('');
  const [bulkLoading, setBulkLoading] = useState(false);
  const [bulkPassword, setBulkPassword] = useState('');
  const [bulkPasswordError, setBulkPasswordError] = useState('');
  const STATIC_SCHOOL_LIST = [
    'Army Public School, Shankar Vihar',
    'DAV Public School',
     ];
  const [schoolList, setSchoolList] = useState([]);
  const [availableSchools, setAvailableSchools] = useState([]);
  React.useEffect(() => {
    const fetchSchools = async () => {
      try {
        const apiBase = 'http://localhost:4000';
        const res = await fetch(`${apiBase}/api/certificates-index`);
        const index = await res.json();
        const available = Object.keys(index).filter(school => (index[school] && index[school].length > 0));
        setAvailableSchools(available);
        setSchoolList(STATIC_SCHOOL_LIST);
      } catch {
        setAvailableSchools([]);
        setSchoolList(STATIC_SCHOOL_LIST);
      }
    };
    fetchSchools();
    // Real-time updates
    const socket = io('http://localhost:4000');
    socket.on('certificatesChanged', () => {
      fetchSchools();
    });
    return () => {
      socket.disconnect();
    };
  }, []);
  // NOTE: You may want to update SCHOOL_PASSWORDS logic to be dynamic if needed
  const SCHOOL_PASSWORDS = {
    'Army Public School, Shankar Vihar': 'School1@',
    'DAV Public School': 'School2@',
  };

  // Bulk download logic
  const handleBulkDownload = async () => {
    if (!selectedSchool) return;
    setBulkPasswordError('');
    // Check password
    if (bulkPassword !== SCHOOL_PASSWORDS[selectedSchool]) {
      setBulkPasswordError('Incorrect password!');
      return;
    }
    setBulkLoading(true);
    showNotification('Bulk download started...', 'success');
    const zip = new JSZip();
    let foundAny = false;
    try {
      // Use backend API for live file list
      const apiBase = 'http://localhost:4000';
      const res = await fetch(`${apiBase}/api/certificates-index`);
      const index = await res.json();
      const files = index[selectedSchool] || [];
      for (const filePath of files) {
        try {
          // Always fetch from backend static server
          const resFile = await fetch(`${apiBase}/${filePath}`);
          if (resFile.ok) {
            const blob = await resFile.blob();
            // Preserve full folder structure in ZIP
            zip.file(filePath, blob);
            foundAny = true;
          }
        } catch {}
      }
    } catch {
      showNotification('Could not load certificates index.', 'error');
      setBulkLoading(false);
      return;
    }
    if (!foundAny) {
      setBulkLoading(false);
      showNotification('No certificates found for this school.', 'error');
      return;
    }
    const zipBlob = await zip.generateAsync({ type: 'blob' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(zipBlob);
    link.download = `${selectedSchool}_certificates.zip`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setBulkLoading(false);
    setBulkModalOpen(false);
    setBulkPassword('');
    showNotification('Bulk certificates ZIP downloaded!', 'success');
  };
  // Bulk download button handler
  const openBulkModal = () => {
  setSelectedSchool('');
  setBulkPassword('');
  setBulkPasswordError('');
  setBulkModalOpen(true);
  };
  const handleSchoolSelect = e => {
  setSelectedSchool(e.target.value);
  setBulkPassword('');
  setBulkPasswordError('');
  };
  const [form, setForm] = useState({
    school: '',
    studentName: '',
    studentClass: '',
    studentSection: '',
    certificateType: ''
  });
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState(null);
  const [modalImg, setModalImg] = useState(null);

  const handleChange = e => {
    setForm({ ...form, [e.target.id]: e.target.value });
  };

  const generateFilenames = (school, className, section, name, type) => {
    // Folder path: certificates/School/Class_XX/Section_YY/
    const folderPath = `certificates/${school}/${className}/${section}/`;
    let filenames = [];
    // Use exact student name (with spaces and case)
    filenames.push(`${name}`);
    if (type) {
      filenames.push(`${name}_${type}`);
    }
    const fullFilenames = [];
    filenames.forEach(filename => {
      imageExtensions.forEach(ext => {
        fullFilenames.push(folderPath + `${filename}.${ext}`);
      });
    });
    return fullFilenames;
  };

  const searchCertificates = async () => {
    const { school, studentName, studentClass, studentSection, certificateType } = form;
    if (!school || !studentName || !studentClass || !studentSection) {
      showNotification('❌ Please fill School, Student Name, Class and Section', 'error');
      return;
    }
    setLoading(true);
    setResults([]);
    const possibleFilenames = generateFilenames(school, `Class_${studentClass}`, `Section_${studentSection}`, studentName, certificateType);
    let foundCertificate = null;
    for (let filename of possibleFilenames) {
      try {
        const response = await fetch(filename);
        if (response.ok) {
          const publicPath = filename.startsWith('/') ? filename : '/' + filename;
          const fileInfo = {
            filename: filename.split('/').pop(),
            path: publicPath,
            size: response.headers.get('content-length'),
            type: response.headers.get('content-type'),
            school,
            className: studentClass,
            section: studentSection,
            studentName: studentName,
            downloadable: true
          };
          foundCertificate = fileInfo;
          break; // Only show one certificate
        }
      } catch (error) {
        continue;
      }
    }
    setResults(foundCertificate ? [foundCertificate] : []);
    setLoading(false);
    if (foundCertificate) {
      showNotification(`✅ Certificate found!`, 'success');
    } else {
      showNotification('Your certificate not found. Please complete your test. Your certificate will be generated after 24 hours of form submission.', 'error');
    }
  };

  const clearSearch = () => {
    setForm({ school: '', studentName: '', studentClass: '', studentSection: '', certificateType: '' });
    setResults([]);
    setLoading(false);
  };

  const showNotification = (message, type) => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  const downloadCertificate = (filePath, filename) => {
    // Ensure path starts with / for public folder
    const publicPath = filePath.startsWith('/') ? filePath : '/' + filePath;
    const link = document.createElement('a');
    link.href = publicPath;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showNotification(`📥 ${filename} download started!`, 'success');
  };

  const openModal = (imagePath) => {
    setModalImg(imagePath);
  };
  const closeModal = () => {
    setModalImg(null);
  };

  return (
    <div className="container">
      <div className="header">
        <h1>🎓 Solar Community Hub -India</h1>
        <p>Studets please Search your Certificate and Download</p>
        <div className="setup-instructions">
          <h3>Participation Instructions</h3>
          <a href="https://forms.office.com/r/XfBnPEq3Ss" target="_blank" rel="noopener noreferrer">Online Form</a><br />
          <ul style={{ listStyle: 'disc', textAlign: 'left', paddingLeft: 40 }}>
            <li>✔️Your certificate will be generated only after 24 hours of form submission, and this form is valid from 26th August to 7th September.</li>
            <li>✔️Enter the name you used while taking the test; the certificate will also be available with the same name.</li>
            <li>✔️If a student has not taken the exam, their certificate will not be available.</li>
            <li>✔️Once the form date is over, no certificate will be generated after that date.</li>
          </ul>
        </div>
      </div>

      <div className="search-card">
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between'}}>
          <h2>🔍 Search Your Certificate</h2>
          <button className="btn" type="button" style={{background:'linear-gradient(120deg,#6c63ff,#48c6ef)',color:'#fff',fontWeight:'bold',marginLeft:12}} onClick={async ()=>{
            setTotalModalOpen(true);
            setTotalsLoading(true);
            try {
              const apiBase = 'http://localhost:4000';
              const res = await fetch(`${apiBase}/api/certificates-index`);
              const index = await res.json();
              const totals = {};
              schoolList.forEach(school => {
                totals[school] = (index[school] || []).length;
              });
              setSchoolTotals(totals);
            } catch {
              setSchoolTotals({});
            }
            setTotalsLoading(false);
          }}>Total</button>
        </div>
      {/* Total Schools Modal */}
      {totalModalOpen && (
        <div className="modal" style={{display:'block',zIndex:1002}}>
          <div className="modal-content" style={{maxWidth:350,margin:'10% auto',background:'#fff',padding:30,borderRadius:12,boxShadow:'0 8px 32px rgba(0,0,0,0.2)',textAlign:'center',position:'relative'}}>
            <span className="close" onClick={()=>setTotalModalOpen(false)} style={{position:'absolute',top:12,right:18,fontSize:28,cursor:'pointer',color:'#888',background:'#f2f2f2',borderRadius:18,width:36,height:36,lineHeight:'36px',textAlign:'center',transition:'background 0.2s',zIndex:10}}>&times;</span>
            <h2 style={{marginTop:10}}>🏫 Schools List</h2>
            {totalsLoading ? (
              <div style={{margin:'18px 0'}}>Loading totals...</div>
            ) : (
              <ul style={{listStyle:'none',padding:0,margin:'18px 0'}}>
                {schoolList.map(school => (
                  <li key={school} style={{padding:'8px 0',fontSize:16,borderBottom:'1px solid #eee',display:'flex',justifyContent:'space-between',opacity: availableSchools.includes(school) ? 1 : 0.5}}>
                    <span>{school}</span>
                    <span style={{fontWeight:'bold',color: availableSchools.includes(school) ? '#28a745' : '#888'}}>
                      {availableSchools.includes(school) ? (schoolTotals[school] ?? 0) + ' certificates' : 'No Data'}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
        <form className="search-form" onSubmit={e => { e.preventDefault(); searchCertificates(); }}>
          <div className="form-group">
            <label htmlFor="school">🏫 School:</label>
            <select id="school" value={form.school} onChange={handleChange} required>
              <option value="">Select School</option>
              {schoolList.map(school => (
                <option key={school} value={school} disabled={!availableSchools.includes(school)}>
                  {school}{!availableSchools.includes(school) ? ' (No Data)' : ''}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="studentName">📝 Student Name:</label>
            <input type="text" id="studentName" value={form.studentName} onChange={handleChange} placeholder="Enter student name" required />
          </div>
          <div className="form-group">
            <label htmlFor="studentClass">📚 Class:</label>
            <select id="studentClass" value={form.studentClass} onChange={handleChange} required>
              <option value="">Select Class</option>
              <option value="5">Class 5</option>
              <option value="6">Class 6</option>
              <option value="7">Class 7</option>
              <option value="8">Class 8</option>
              <option value="9">Class 9</option>
              <option value="10">Class 10</option>
              <option value="11">Class 11</option>
              <option value="12">Class 12</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="studentSection">🎯 Section :</label>
            <select id="studentSection" value={form.studentSection} onChange={handleChange} required>
              <option value="">Select Section</option>
              <option value="A">Section A</option>
              <option value="B">Section B</option>
              <option value="C">Section C</option>
              <option value="D">Section D</option>
              <option value="E">Section E</option>
              <option value="F">Section F</option>
              <option value="G">Section G</option>
              <option value="H">Section H</option>
              <option value="I">Section I</option>
              <option value="J">Section J</option>
              <option value="K">Section K</option>
              <option value="L">Section L</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="certificateType">📜 Certificate Type :</label>
            <select id="certificateType" value={form.certificateType} onChange={handleChange}>
              <option value="">Types </option>
              <option value="certificate">Certificate</option>
            </select>
          </div>
          <div className="btn-container form-group full-width">
          {/* Remove buttons from inside the form */}
          </div>
        </form>
        {/* Main action buttons row below the form */}
        <div style={{display:'flex',gap:'12px',marginTop:'18px',flexWrap:'wrap',justifyContent:'center'}}>
          <button className="btn" type="button" style={{background:'linear-gradient(120deg,#007bff,#00c6ff)',color:'#fff',fontWeight:'bold'}} onClick={searchCertificates}>🔍 Search Certificate</button>
          <button className="btn" type="button" style={{background:'linear-gradient(120deg,#6c757d,#adb5bd)',color:'#fff',fontWeight:'bold'}} onClick={clearSearch}>🧹 Clear Form</button>
          <button className="btn" type="button" style={{background:'linear-gradient(120deg,#28a745,#20c997)',color:'#fff',fontWeight:'bold'}} onClick={openBulkModal}>👨‍🏫 Teacher Certificates</button>
          <button className="btn" type="button" style={{background:'linear-gradient(120deg,#ffc107,#ff9800)',color:'#fff',fontWeight:'bold'}} onClick={openCsvModal}>📄 Teacher CSV</button>
      {/* Teacher CSV Modal */}
      {csvModalOpen && (
        <div className="modal" style={{display:'block',zIndex:1002}}>
          <div className="modal-content" style={{maxWidth:350,margin:'10% auto',background:'#fff',padding:30,borderRadius:12,boxShadow:'0 8px 32px rgba(0,0,0,0.2)',textAlign:'center',position:'relative'}}>
            <span className="close" onClick={()=>setCsvModalOpen(false)} style={{position:'absolute',top:12,right:18,fontSize:28,cursor:'pointer',color:'#888',background:'#f2f2f2',borderRadius:18,width:36,height:36,lineHeight:'36px',textAlign:'center',transition:'background 0.2s',zIndex:10}}>&times;</span>
            <h2 style={{marginTop:10}}><span role="img" aria-label="school">🏫</span> Select School for Teacher CSV</h2>
            <select value={csvSchool} onChange={handleCsvSchoolSelect} style={{width:'100%',padding:'10px',margin:'18px 0',borderRadius:8,border:'1.5px solid #d1d5db',fontSize:15}}>
              <option value="">Select School</option>
              {schoolList.map(school => (
                <option key={school} value={school} disabled={!availableSchools.includes(school)}>
                  {school}{!availableSchools.includes(school) ? ' (No Data)' : ''}
                </option>
              ))}
            </select>
            {csvSchool && (
              <div style={{margin:'10px 0'}}>
                <input
                  type="password"
                  placeholder="Enter password for CSV download"
                  value={csvPassword}
                  onChange={e => setCsvPassword(e.target.value)}
                  style={{width:'100%',padding:'10px',borderRadius:8,border:'1.5px solid #d1d5db',fontSize:15}}
                />
                {csvPasswordError && <div style={{color:'red',marginTop:6}}>{csvPasswordError}</div>}
              </div>
            )}
            <button className="btn" style={{background:'linear-gradient(120deg,#ffc107,#ff9800)',margin:'10px 0'}} onClick={handleTeacherCSVDownload} disabled={!csvSchool || csvLoading}>
              {csvLoading ? 'Downloading...' : 'Download Teacher CSV'}
            </button>
          </div>
        </div>
      )}
        </div>
        {/* Bulk School Select Modal */}
        {bulkModalOpen && (
          <div className="modal" style={{display:'block',zIndex:1002}}>
            <div className="modal-content" style={{maxWidth:350,margin:'10% auto',background:'#fff',padding:30,borderRadius:12,boxShadow:'0 8px 32px rgba(0,0,0,0.2)',textAlign:'center',position:'relative'}}>
              <span className="close" onClick={()=>setBulkModalOpen(false)} style={{position:'absolute',top:12,right:18,fontSize:28,cursor:'pointer',color:'#888',background:'#f2f2f2',borderRadius:18,width:36,height:36,lineHeight:'36px',textAlign:'center',transition:'background 0.2s',zIndex:10}}>&times;</span>
              <h2 style={{marginTop:10}}><span role="img" aria-label="school">🏫</span> Select School for Bulk Download</h2>
              <select value={selectedSchool} onChange={handleSchoolSelect} style={{width:'100%',padding:'10px',margin:'18px 0',borderRadius:8,border:'1.5px solid #d1d5db',fontSize:15}}>
                <option value="">Select School</option>
                {schoolList.map(school => (
                  <option key={school} value={school} disabled={!availableSchools.includes(school)}>
                    {school}{!availableSchools.includes(school) ? ' (No Data)' : ''}
                  </option>
                ))}
              </select>
              {selectedSchool && (
                <div style={{margin:'10px 0'}}>
                  <input
                    type="password"
                    placeholder="Enter password for bulk download"
                    value={bulkPassword}
                    onChange={e => setBulkPassword(e.target.value)}
                    style={{width:'100%',padding:'10px',borderRadius:8,border:'1.5px solid #d1d5db',fontSize:15}}
                  />
                  {bulkPasswordError && <div style={{color:'red',marginTop:6}}>{bulkPasswordError}</div>}
                </div>
              )}
              <button className="btn" style={{background:'linear-gradient(120deg,#28a745,#20c997)',margin:'10px 0'}} onClick={handleBulkDownload} disabled={!selectedSchool || bulkLoading}>
                {bulkLoading ? 'Downloading...' : 'Download All Certificates'}
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="results-section">
        <h2>📋 Search Results</h2>
        <div id="searchResults">
          {loading ? (
            <div className="loading">Searching certificates...</div>
          ) : results.length === 0 ? (
            <div className="no-results">
              <p>🔍 Fill out the form above to search for your certificate </p>
            </div>
          ) : (
            <div className="results-grid">
              {results.map((cert, idx) => {
                const isImage = cert.type && cert.type.startsWith('image/');
                const fileSize = cert.size ? `${(cert.size / 1024).toFixed(1)} KB` : 'Unknown';
                return (
                  <div className="certificate-card" key={idx}>
                    {isImage ? (
                      <img src={cert.path} alt="Certificate" className="certificate-preview" onClick={() => openModal(cert.path)} onError={e => e.target.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjZjBmMGYwIi8+PHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtZmFtaWx5PSJBcmlhbCIgZm9udC1zaXplPSIxNCIgZmlsbD0iIzk5OSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPkNlcnRpZmljYXRlPC90ZXh0Pjwvc3ZnPg=='} />
                    ) : (
                      <div className="certificate-preview" style={{display:'flex',alignItems:'center',justifyContent:'center',background:'#f0f0f0',color:'#666'}}>
                        📄 {cert.filename.split('.').pop().toUpperCase()} File
                      </div>
                    )}
                    <div className="certificate-info">
                      <h3>📜 Certificate Found!</h3>
                      <p><strong>Student:</strong> <span>{cert.studentName || 'Unknown'}</span></p>
                      <p><strong>Class:</strong> <span>{cert.className || 'Unknown'}</span></p>
                      <p><strong>Section:</strong> <span>{cert.section || 'Unknown'}</span></p>
                      <p><strong>School:</strong> <span>{cert.school || 'Unknown'}</span></p>
                      {cert.certificateType && <p><strong>Type:</strong> <span>{cert.certificateType}</span></p>}
                      <p><strong>File:</strong> <span>{cert.filename}</span></p>
                      <p><strong>Size:</strong> <span>{fileSize}</span></p>
                    </div>
                    <button className="btn download-btn" onClick={() => cert.downloadable ? downloadCertificate(cert.path, cert.filename) : null} disabled={!cert.downloadable}>
                      📥 Download Certificate
                    </button>
                    {isImage && (
                      <button className="btn view-btn" onClick={() => openModal(cert.path)}>
                        👁️ View Full Size
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Modal for full-size image view */}
      {modalImg && (
        <div className="modal" style={{display:'block'}} onClick={closeModal}>
          <span className="close" onClick={closeModal}>&times;</span>
          <img className="modal-content" src={modalImg} alt="Certificate" />
        </div>
      )}

      {/* Notification */}
      {notification && (
        <div style={{
          position: 'fixed',
          top: 20,
          right: 20,
          background: notification.type === 'success' ? 'linear-gradient(135deg, #28a745, #20c997)' : 'linear-gradient(135deg, #dc3545, #c82333)',
          color: 'white',
          padding: '15px 25px',
          borderRadius: 10,
          fontWeight: 'bold',
          zIndex: 1001,
          boxShadow: '0 10px 25px rgba(0,0,0,0.3)',
          animation: 'slideInRight 0.5s ease-out'
        }}>
          {notification.message}
        </div>
      )}
    </div>
  );
}

export default App;
