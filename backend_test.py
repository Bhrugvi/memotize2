#!/usr/bin/env python3

import requests
import json
import sys
import os
from datetime import datetime
import tempfile
import io

# Backend URL from environment
BACKEND_URL = "https://qna-generator-1.preview.emergentagent.com"
API_BASE = f"{BACKEND_URL}/api"

class MemotizeAPITester:
    def __init__(self):
        self.token = None
        self.user_data = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, response_data=None, error=None):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
        
        result = {
            "test_name": name,
            "success": success,
            "response": response_data,
            "error": str(error) if error else None,
            "timestamp": datetime.now().isoformat()
        }
        self.test_results.append(result)
        
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status} | {name}")
        if error:
            print(f"      Error: {error}")
        if response_data and isinstance(response_data, dict):
            print(f"      Response: {json.dumps(response_data, indent=2)}")
        print()

    def test_auth_register(self):
        """Test user registration"""
        test_email = f"test_{datetime.now().strftime('%Y%m%d_%H%M%S')}@example.com"
        test_password = "TestPassword123!"
        
        try:
            response = requests.post(f"{API_BASE}/auth/register", json={
                "email": test_email,
                "password": test_password
            })
            
            if response.status_code == 200:
                data = response.json()
                self.token = data.get('token')
                self.user_data = data.get('user')
                self.log_test("User Registration", True, data)
                return True
            else:
                self.log_test("User Registration", False, response.json(), f"Status: {response.status_code}")
                return False
        except Exception as e:
            self.log_test("User Registration", False, error=e)
            return False

    def test_auth_login(self):
        """Test user login"""
        if not self.user_data:
            self.log_test("User Login", False, error="No user data from registration")
            return False
            
        try:
            response = requests.post(f"{API_BASE}/auth/login", json={
                "email": self.user_data['email'],
                "password": "TestPassword123!"
            })
            
            if response.status_code == 200:
                data = response.json()
                self.token = data.get('token')  # Update token
                self.log_test("User Login", True, data)
                return True
            else:
                self.log_test("User Login", False, response.json(), f"Status: {response.status_code}")
                return False
        except Exception as e:
            self.log_test("User Login", False, error=e)
            return False

    def test_auth_me(self):
        """Test getting current user info"""
        if not self.token:
            self.log_test("Get Current User", False, error="No authentication token")
            return False
            
        try:
            headers = {'Authorization': f'Bearer {self.token}'}
            response = requests.get(f"{API_BASE}/auth/me", headers=headers)
            
            if response.status_code == 200:
                data = response.json()
                self.log_test("Get Current User", True, data)
                return True
            else:
                self.log_test("Get Current User", False, response.json(), f"Status: {response.status_code}")
                return False
        except Exception as e:
            self.log_test("Get Current User", False, error=e)
            return False

    def test_documents_list_empty(self):
        """Test listing documents (should be empty initially)"""
        if not self.token:
            self.log_test("List Documents (Empty)", False, error="No authentication token")
            return False
            
        try:
            headers = {'Authorization': f'Bearer {self.token}'}
            response = requests.get(f"{API_BASE}/documents", headers=headers)
            
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list) and len(data) == 0:
                    self.log_test("List Documents (Empty)", True, data)
                    return True
                else:
                    self.log_test("List Documents (Empty)", False, data, "Expected empty list")
                    return False
            else:
                self.log_test("List Documents (Empty)", False, response.json(), f"Status: {response.status_code}")
                return False
        except Exception as e:
            self.log_test("List Documents (Empty)", False, error=e)
            return False

    def test_question_without_documents(self):
        """Test asking question without any documents"""
        if not self.token:
            self.log_test("Ask Question (No Docs)", False, error="No authentication token")
            return False
            
        try:
            headers = {'Authorization': f'Bearer {self.token}'}
            response = requests.post(f"{API_BASE}/questions/ask", 
                                   json={"question": "What is the main topic of the document?"}, 
                                   headers=headers)
            
            # This should fail with 404 since no documents are uploaded
            if response.status_code == 404:
                data = response.json()
                self.log_test("Ask Question (No Docs)", True, data)
                return True
            else:
                self.log_test("Ask Question (No Docs)", False, response.json(), f"Expected 404, got {response.status_code}")
                return False
        except Exception as e:
            self.log_test("Ask Question (No Docs)", False, error=e)
            return False

    def test_history_empty(self):
        """Test getting history (should be empty initially)"""
        if not self.token:
            self.log_test("Get History (Empty)", False, error="No authentication token")
            return False
            
        try:
            headers = {'Authorization': f'Bearer {self.token}'}
            response = requests.get(f"{API_BASE}/history", headers=headers)
            
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list):
                    self.log_test("Get History (Empty)", True, {"count": len(data)})
                    return True
                else:
                    self.log_test("Get History (Empty)", False, data, "Expected list")
                    return False
            else:
                self.log_test("Get History (Empty)", False, response.json(), f"Status: {response.status_code}")
                return False
        except Exception as e:
            self.log_test("Get History (Empty)", False, error=e)
            return False

    def test_excel_upload_invalid(self):
        """Test Excel upload with invalid file"""
        if not self.token:
            self.log_test("Excel Upload (Invalid)", False, error="No authentication token")
            return False
            
        try:
            headers = {'Authorization': f'Bearer {self.token}'}
            
            # Create a fake text file
            fake_file = io.StringIO("This is not an Excel file")
            files = {'file': ('test.txt', fake_file, 'text/plain')}
            
            response = requests.post(f"{API_BASE}/excel/upload", 
                                   files=files, 
                                   headers=headers)
            
            # Should fail with 400 for invalid file type
            if response.status_code == 400:
                data = response.json()
                self.log_test("Excel Upload (Invalid)", True, data)
                return True
            else:
                self.log_test("Excel Upload (Invalid)", False, response.json(), f"Expected 400, got {response.status_code}")
                return False
        except Exception as e:
            self.log_test("Excel Upload (Invalid)", False, error=e)
            return False

    def test_pdf_upload_invalid(self):
        """Test PDF upload with invalid file"""
        if not self.token:
            self.log_test("PDF Upload (Invalid)", False, error="No authentication token")
            return False
            
        try:
            headers = {'Authorization': f'Bearer {self.token}'}
            
            # Create a fake text file
            fake_file = io.StringIO("This is not a PDF file")
            files = {'file': ('test.txt', fake_file, 'text/plain')}
            
            response = requests.post(f"{API_BASE}/documents/upload", 
                                   files=files, 
                                   headers=headers)
            
            # Should fail with 400 for invalid file type
            if response.status_code == 400:
                data = response.json()
                self.log_test("PDF Upload (Invalid)", True, data)
                return True
            else:
                self.log_test("PDF Upload (Invalid)", False, response.json(), f"Expected 400, got {response.status_code}")
                return False
        except Exception as e:
            self.log_test("PDF Upload (Invalid)", False, error=e)
            return False

    def test_unauthorized_access(self):
        """Test accessing protected endpoints without token"""
        try:
            # Test accessing documents without token
            response = requests.get(f"{API_BASE}/documents")
            
            if response.status_code == 401:
                self.log_test("Unauthorized Access", True, {"message": "Access denied as expected"})
                return True
            else:
                self.log_test("Unauthorized Access", False, response.json(), f"Expected 401, got {response.status_code}")
                return False
        except Exception as e:
            self.log_test("Unauthorized Access", False, error=e)
            return False

    def run_all_tests(self):
        """Run all backend tests"""
        print("🚀 Starting Memotize Backend API Tests")
        print("=" * 50)
        
        # Test authentication flow
        if not self.test_auth_register():
            print("❌ Registration failed, stopping tests")
            return False
            
        self.test_auth_login()
        self.test_auth_me()
        
        # Test protected endpoints
        self.test_documents_list_empty()
        self.test_question_without_documents()
        self.test_history_empty()
        
        # Test file upload validation
        self.test_excel_upload_invalid()
        self.test_pdf_upload_invalid()
        
        # Test security
        self.test_unauthorized_access()
        
        # Print summary
        print("=" * 50)
        print(f"📊 Test Summary: {self.tests_passed}/{self.tests_run} tests passed")
        
        success_rate = (self.tests_passed / self.tests_run) * 100 if self.tests_run > 0 else 0
        print(f"📈 Success Rate: {success_rate:.1f}%")
        
        return success_rate >= 80

def main():
    tester = MemotizeAPITester()
    
    try:
        success = tester.run_all_tests()
        
        # Save detailed results
        results_file = "/app/test_reports/backend_api_results.json"
        with open(results_file, 'w') as f:
            json.dump({
                "summary": {
                    "total_tests": tester.tests_run,
                    "passed_tests": tester.tests_passed,
                    "success_rate": (tester.tests_passed / tester.tests_run) * 100 if tester.tests_run > 0 else 0,
                    "timestamp": datetime.now().isoformat()
                },
                "test_results": tester.test_results
            }, f, indent=2)
        
        print(f"\n💾 Detailed results saved to: {results_file}")
        
        return 0 if success else 1
        
    except Exception as e:
        print(f"❌ Test execution failed: {e}")
        return 1

if __name__ == "__main__":
    sys.exit(main())