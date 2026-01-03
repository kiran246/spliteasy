import React, { useState } from 'react';
import * as XLSX from 'xlsx';
import { Upload, Users, DollarSign, ArrowRight, CheckCircle, FileSpreadsheet, AlertCircle } from 'lucide-react';

export default function ExpenseSplitter() {
  const [expenses, setExpenses] = useState([]);
  const [settlements, setSettlements] = useState([]);
  const [people, setPeople] = useState(new Set());
  const [fileLoaded, setFileLoaded] = useState(false);
  const [totalExpenses, setTotalExpenses] = useState(0);

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const workbook = XLSX.read(event.target.result, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const data = XLSX.utils.sheet_to_json(worksheet);

        console.log('Raw data:', data);

        // Filter out empty rows
        const validData = data.filter(row => {
          const payer = String(row.Payer || '').trim();
          const amount = parseFloat(row.Amount || 0);
          return payer && !isNaN(amount) && amount > 0;
        });

        console.log('Valid data:', validData);

        // Get all person columns (columns that are not standard fields)
        const standardColumns = ['Date', 'Description', 'Description ', 'Amount', 'Payer', 'SharedWith', 'Split', 'People'];
        const firstRow = validData[0] || {};
        const personColumns = Object.keys(firstRow).filter(col => 
          !standardColumns.includes(col) && 
          !isNaN(parseFloat(firstRow[col]))
        );

        console.log('Detected person columns:', personColumns);

        const allPeople = new Set(personColumns);
        const balances = {};

        // Initialize balances
        personColumns.forEach(person => {
          balances[person] = 0;
        });

        const parsedExpenses = validData.map((row, index) => {
          const payer = String(row.Payer || '').trim();
          const amount = parseFloat(row.Amount || 0);
          const description = String(row.Description || row['Description '] || `Expense ${index + 1}`).trim();
          
          // Get split amounts for each person
          const splits = {};
          personColumns.forEach(person => {
            const personAmount = parseFloat(row[person] || 0);
            splits[person] = personAmount;
            
            // Update balances
            if (person === payer) {
              // Payer paid the full amount but only owes their share
              balances[person] += amount - personAmount;
            } else {
              // Others owe their share
              balances[person] -= personAmount;
            }
          });

          return {
            id: index,
            payer,
            amount,
            description,
            splits
          };
        });

        console.log('Final balances:', balances);

        setPeople(allPeople);
        setExpenses(parsedExpenses);
        setTotalExpenses(parsedExpenses.reduce((sum, e) => sum + e.amount, 0));
        
        // Calculate settlements
        calculateSettlements(balances);
        setFileLoaded(true);

      } catch (error) {
        console.error('Error reading file:', error);
        alert('Error reading file: ' + error.message);
      }
    };
    reader.readAsBinaryString(file);
  };

  const calculateSettlements = (balances) => {
    console.log('Calculating settlements from balances:', balances);

    // Separate debtors (negative balance = owes money) and creditors (positive balance = owed money)
    const debtors = [];
    const creditors = [];

    Object.entries(balances).forEach(([person, balance]) => {
      if (balance < -0.01) {
        debtors.push({ person, amount: -balance });
      } else if (balance > 0.01) {
        creditors.push({ person, amount: balance });
      }
    });

    console.log('Debtors (owe money):', debtors);
    console.log('Creditors (owed money):', creditors);

    // Greedy algorithm to minimize transactions
    const settlementsResult = [];
    let i = 0, j = 0;

    while (i < debtors.length && j < creditors.length) {
      const debt = debtors[i].amount;
      const credit = creditors[j].amount;
      const settleAmount = Math.min(debt, credit);

      settlementsResult.push({
        from: debtors[i].person,
        to: creditors[j].person,
        amount: settleAmount
      });

      debtors[i].amount -= settleAmount;
      creditors[j].amount -= settleAmount;

      if (debtors[i].amount < 0.01) i++;
      if (creditors[j].amount < 0.01) j++;
    }

    console.log('Final settlements:', settlementsResult);
    setSettlements(settlementsResult);
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      padding: '2rem',
      fontFamily: '"DM Sans", -apple-system, sans-serif'
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;700&family=Space+Mono:wght@700&display=swap');
        
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes slideInLeft {
          from {
            opacity: 0;
            transform: translateX(-20px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }

        .animate-in {
          animation: fadeInUp 0.6s ease-out;
        }

        .animate-slide {
          animation: slideInLeft 0.5s ease-out;
        }

        .upload-zone {
          transition: all 0.3s ease;
          cursor: pointer;
        }

        .upload-zone:hover {
          transform: translateY(-4px);
          box-shadow: 0 20px 40px rgba(0,0,0,0.2);
        }

        .expense-card {
          transition: all 0.3s ease;
        }

        .expense-card:hover {
          transform: translateX(8px);
        }

        .settlement-card {
          transition: all 0.3s ease;
        }

        .settlement-card:hover {
          transform: scale(1.02);
        }
      `}</style>

      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        {/* Header */}
        <div className="animate-in" style={{ textAlign: 'center', marginBottom: '3rem' }}>
          <h1 style={{
            fontSize: '3.5rem',
            fontWeight: '700',
            color: 'white',
            margin: '0 0 0.5rem 0',
            fontFamily: "'Space Mono', monospace",
            textShadow: '0 4px 12px rgba(0,0,0,0.2)'
          }}>
            SplitEasy
          </h1>
          <p style={{
            fontSize: '1.1rem',
            color: 'rgba(255,255,255,0.9)',
            fontWeight: '500'
          }}>
            Upload your expenses and settle up in seconds
          </p>
        </div>

        {/* Upload Section */}
        {!fileLoaded && (
          <div className="animate-in" style={{ marginBottom: '2rem' }}>
            <label className="upload-zone" style={{
              display: 'block',
              background: 'white',
              borderRadius: '20px',
              padding: '3rem',
              textAlign: 'center',
              boxShadow: '0 10px 30px rgba(0,0,0,0.2)',
              border: '3px dashed #e0e0e0'
            }}>
              <input
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleFileUpload}
                style={{ display: 'none' }}
              />
              <FileSpreadsheet size={64} style={{ margin: '0 auto 1rem', color: '#667eea' }} />
              <h2 style={{
                fontSize: '1.5rem',
                color: '#333',
                margin: '0 0 0.5rem 0',
                fontWeight: '700'
              }}>
                Drop your expense file here
              </h2>
              <div style={{
                background: '#f8f9fa',
                borderRadius: '12px',
                padding: '1.5rem',
                marginTop: '1.5rem',
                textAlign: 'left',
                maxWidth: '600px',
                margin: '1.5rem auto 0'
              }}>
                <p style={{ color: '#666', fontSize: '0.9rem', margin: '0 0 1rem 0', fontWeight: '600' }}>
                  Expected format:
                </p>
                <div style={{ fontSize: '0.85rem', color: '#666', lineHeight: '1.8' }}>
                  • <strong>Payer</strong> - Who paid<br/>
                  • <strong>Amount</strong> - Total amount<br/>
                  • <strong>Person columns</strong> (Kiran, Janardhan, etc.) - Amount each person owes<br/>
                  • <strong>Description</strong> (optional) - What it was for
                </div>
              </div>
              <button style={{
                marginTop: '1.5rem',
                padding: '0.75rem 2rem',
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                color: 'white',
                border: 'none',
                borderRadius: '12px',
                fontSize: '1rem',
                fontWeight: '600',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                transition: 'transform 0.2s'
              }}
              onMouseEnter={(e) => e.target.style.transform = 'scale(1.05)'}
              onMouseLeave={(e) => e.target.style.transform = 'scale(1)'}
              >
                <Upload size={20} />
                Choose File
              </button>
            </label>
          </div>
        )}

        {fileLoaded && (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(500px, 1fr))',
            gap: '2rem'
          }}>
            {/* Expenses List */}
            <div className="animate-in">
              <div style={{
                background: 'white',
                borderRadius: '20px',
                padding: '2rem',
                boxShadow: '0 10px 30px rgba(0,0,0,0.2)'
              }}>
                <h2 style={{
                  fontSize: '1.5rem',
                  color: '#333',
                  margin: '0 0 1.5rem 0',
                  fontWeight: '700',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}>
                  <DollarSign size={24} style={{ color: '#667eea' }} />
                  Expenses ({expenses.length})
                </h2>
                <div style={{ maxHeight: '500px', overflowY: 'auto' }}>
                  {expenses.map((expense, idx) => (
                    <div
                      key={expense.id}
                      className="expense-card animate-slide"
                      style={{
                        padding: '1rem',
                        background: '#f8f9fa',
                        borderRadius: '12px',
                        marginBottom: '0.75rem',
                        borderLeft: '4px solid #667eea',
                        animationDelay: `${idx * 0.05}s`
                      }}
                    >
                      <div style={{ marginBottom: '0.5rem' }}>
                        <div style={{ fontWeight: '600', color: '#333', marginBottom: '0.25rem' }}>
                          {expense.description}
                        </div>
                        <div style={{ fontSize: '0.85rem', color: '#666' }}>
                          Paid by <strong>{expense.payer}</strong>
                          {' • '}
                          <span style={{
                            fontWeight: '700',
                            color: '#667eea',
                            fontFamily: "'Space Mono', monospace"
                          }}>
                            ${expense.amount.toFixed(2)}
                          </span>
                        </div>
                      </div>
                      <div style={{
                        fontSize: '0.8rem',
                        color: '#888',
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: '0.5rem',
                        marginTop: '0.5rem'
                      }}>
                        {Object.entries(expense.splits)
                          .filter(([_, amount]) => amount > 0)
                          .map(([person, amount]) => (
                            <span key={person} style={{
                              background: person === expense.payer ? '#e0e7ff' : '#f0fdf4',
                              padding: '0.25rem 0.5rem',
                              borderRadius: '6px',
                              fontSize: '0.75rem'
                            }}>
                              {person}: ${amount.toFixed(2)}
                            </span>
                          ))
                        }
                      </div>
                    </div>
                  ))}
                </div>
                <button
                  onClick={() => {
                    setFileLoaded(false);
                    setExpenses([]);
                    setSettlements([]);
                    setPeople(new Set());
                  }}
                  style={{
                    marginTop: '1rem',
                    padding: '0.5rem 1rem',
                    background: '#f0f0f0',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontSize: '0.9rem',
                    fontWeight: '500',
                    color: '#666',
                    width: '100%'
                  }}
                >
                  Upload New File
                </button>
              </div>
            </div>

            {/* Settlements */}
            <div className="animate-in" style={{ animationDelay: '0.2s' }}>
              <div style={{
                background: 'white',
                borderRadius: '20px',
                padding: '2rem',
                boxShadow: '0 10px 30px rgba(0,0,0,0.2)'
              }}>
                <h2 style={{
                  fontSize: '1.5rem',
                  color: '#333',
                  margin: '0 0 1.5rem 0',
                  fontWeight: '700',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}>
                  <CheckCircle size={24} style={{ color: '#10b981' }} />
                  Settlements ({settlements.length})
                </h2>
                {settlements.length === 0 ? (
                  <div style={{
                    textAlign: 'center',
                    padding: '3rem 1rem',
                    color: '#999'
                  }}>
                    <Users size={48} style={{ margin: '0 auto 1rem', opacity: 0.3 }} />
                    <p>All settled up! 🎉</p>
                  </div>
                ) : (
                  <div style={{ maxHeight: '500px', overflowY: 'auto' }}>
                    {settlements.map((settlement, idx) => (
                      <div
                        key={idx}
                        className="settlement-card animate-slide"
                        style={{
                          padding: '1.25rem',
                          background: 'linear-gradient(135deg, #f0f4ff 0%, #e8f0fe 100%)',
                          borderRadius: '12px',
                          marginBottom: '0.75rem',
                          border: '2px solid #e0e7ff',
                          animationDelay: `${idx * 0.05}s`
                        }}
                      >
                        <div style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '1rem'
                        }}>
                          <div style={{ flex: 1 }}>
                            <div style={{
                              fontWeight: '600',
                              color: '#333',
                              marginBottom: '0.25rem'
                            }}>
                              {settlement.from}
                            </div>
                            <div style={{ fontSize: '0.85rem', color: '#666' }}>
                              owes
                            </div>
                          </div>
                          <ArrowRight size={24} style={{ color: '#667eea' }} />
                          <div style={{ flex: 1, textAlign: 'right' }}>
                            <div style={{
                              fontWeight: '600',
                              color: '#333',
                              marginBottom: '0.25rem'
                            }}>
                              {settlement.to}
                            </div>
                            <div style={{
                              fontSize: '1.25rem',
                              fontWeight: '700',
                              color: '#10b981',
                              fontFamily: "'Space Mono', monospace"
                            }}>
                              ${settlement.amount.toFixed(2)}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        {fileLoaded && (
          <div className="animate-in" style={{
            marginTop: '2rem',
            textAlign: 'center',
            color: 'rgba(255,255,255,0.8)',
            fontSize: '0.9rem',
            animationDelay: '0.4s'
          }}>
            Total expenses: <strong>${totalExpenses.toFixed(2)}</strong>
            {' • '}
            {people.size} {people.size === 1 ? 'person' : 'people'} involved
          </div>
        )}
      </div>
    </div>
  );
}
