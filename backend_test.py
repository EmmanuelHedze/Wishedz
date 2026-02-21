#!/usr/bin/env python3
import requests
import sys
import json
from datetime import datetime

class HumLyricsAPITester:
    def __init__(self, base_url="https://hum-to-lyrics.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.session = requests.Session()
        self.tests_run = 0
        self.tests_passed = 0
        print(f"🔧 Testing API at: {self.base_url}")

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint.lstrip('/')}"
        test_headers = {'Content-Type': 'application/json'}
        if headers:
            test_headers.update(headers)

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = self.session.get(url, headers=test_headers, timeout=30)
            elif method == 'POST':
                response = self.session.post(url, json=data, headers=test_headers, timeout=30)
            elif method == 'DELETE':
                response = self.session.delete(url, headers=test_headers, timeout=30)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    if isinstance(response_data, dict) and len(str(response_data)) < 200:
                        print(f"   Response: {response_data}")
                except:
                    print(f"   Response length: {len(response.content)} bytes")
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_data = response.json()
                    print(f"   Error: {error_data}")
                except:
                    print(f"   Raw response: {response.text[:200]}...")

            return success, response.json() if response.content else {}

        except requests.exceptions.Timeout:
            print(f"❌ Failed - Request timeout")
            return False, {}
        except requests.exceptions.ConnectionError:
            print(f"❌ Failed - Connection error")
            return False, {}
        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_root_endpoint(self):
        """Test root API endpoint"""
        return self.run_test(
            "Root API Endpoint",
            "GET",
            "/",
            200
        )

    def test_dev_status(self):
        """Test dev-status endpoint"""
        success, response = self.run_test(
            "Dev Status Endpoint",
            "GET",
            "/dev-status",
            200
        )
        
        if success and isinstance(response, dict):
            if response.get("dev_mode") == True:
                print(f"   ✓ Dev mode is correctly enabled: {response.get('dev_mode')}")
            else:
                print(f"   ❌ Dev mode not enabled or incorrect value: {response.get('dev_mode')}")
                success = False
        
        return success, response

    def test_packages_endpoint(self):
        """Test credit packages endpoint"""
        success, response = self.run_test(
            "Credit Packages Endpoint", 
            "GET",
            "/packages",
            200
        )
        
        if success:
            expected_packages = ["starter", "popular", "pro"]
            if isinstance(response, dict):
                found_packages = list(response.keys())
                if all(pkg in found_packages for pkg in expected_packages):
                    print(f"   ✓ All expected packages found: {found_packages}")
                else:
                    print(f"   ⚠️  Expected packages: {expected_packages}, found: {found_packages}")
                    
                # Check package structure
                for pkg_id, pkg_data in response.items():
                    if isinstance(pkg_data, dict):
                        required_fields = ["credits", "amount", "name"]
                        missing_fields = [field for field in required_fields if field not in pkg_data]
                        if not missing_fields:
                            print(f"   ✓ Package '{pkg_id}' has all required fields")
                        else:
                            print(f"   ⚠️  Package '{pkg_id}' missing fields: {missing_fields}")
        
        return success, response

    def test_auth_me_unauthorized(self):
        """Test /auth/me without authentication"""
        return self.run_test(
            "Auth Me - Unauthorized",
            "GET", 
            "/auth/me",
            401
        )

    def test_protected_endpoints_unauthorized(self):
        """Test that protected endpoints return 401"""
        endpoints_to_test = [
            ("/favorites", "GET", "Get Favorites - Unauthorized"),
            ("/history", "GET", "Get History - Unauthorized"),
            ("/songs/identify", "POST", "Song Identify - Unauthorized"),
            ("/songs/search", "POST", "Song Search - Unauthorized")
        ]
        
        results = []
        for endpoint, method, test_name in endpoints_to_test:
            test_data = {"description": "test"} if "songs" in endpoint else None
            success, _ = self.run_test(test_name, method, endpoint, 401, data=test_data)
            results.append(success)
        
        return all(results)

    def test_demo_endpoints(self):
        """Test demo endpoints for dev mode"""
        print("\n🔬 DEMO ENDPOINT TESTS (Dev Mode)")
        
        # Test song identification demo
        identify_success, identify_response = self.run_test(
            "Demo Song Identify",
            "POST",
            "/songs/identify-demo",
            200,
            data={"description": "A song that goes la la la with piano"}
        )
        
        if identify_success and isinstance(identify_response, dict):
            required_fields = ["song_id", "title", "artist", "lyrics"]
            missing_fields = [field for field in required_fields if field not in identify_response]
            if not missing_fields:
                print(f"   ✓ Song identify demo returned all required fields")
            else:
                print(f"   ❌ Missing fields in identify demo: {missing_fields}")
                identify_success = False
        
        # Test lyrics search demo
        search_success, search_response = self.run_test(
            "Demo Lyrics Search",
            "POST", 
            "/songs/search-demo",
            200,
            data={"query": "Bohemian Rhapsody", "language": "en"}
        )
        
        if search_success and isinstance(search_response, dict):
            required_fields = ["song_id", "title", "artist", "lyrics"]
            missing_fields = [field for field in required_fields if field not in search_response]
            if not missing_fields:
                print(f"   ✓ Lyrics search demo returned all required fields")
            else:
                print(f"   ❌ Missing fields in search demo: {missing_fields}")
                search_success = False
        
        return identify_success and search_success
    
    def test_identify_with_alternatives_endpoint(self):
        """Test NEW identify-with-alternatives endpoint with confidence scoring"""
        print("\n🎯 NEW FEATURES - IDENTIFY WITH ALTERNATIVES")
        
        # Test high confidence scenario (exact song match)
        high_conf_success, high_conf_response = self.run_test(
            "Identify With Alternatives - High Confidence",
            "POST",
            "/songs/identify-with-alternatives",
            200,
            data={"description": "Bohemian Rhapsody by Queen"}
        )
        
        if high_conf_success and isinstance(high_conf_response, dict):
            required_fields = ["primary_match", "needs_confirmation", "alternatives", "message"]
            missing_fields = [field for field in required_fields if field not in high_conf_response]
            if not missing_fields:
                print(f"   ✓ All required response fields present")
                
                # Check primary_match structure
                primary = high_conf_response.get("primary_match", {})
                match_fields = ["song_id", "title", "artist", "confidence"]
                missing_match_fields = [field for field in match_fields if field not in primary]
                
                if not missing_match_fields:
                    print(f"   ✓ Primary match has all required fields")
                    confidence = primary.get("confidence", 0)
                    needs_confirmation = high_conf_response.get("needs_confirmation", True)
                    
                    # Check confidence logic
                    if confidence >= 80 and not needs_confirmation:
                        print(f"   ✓ High confidence logic working (confidence: {confidence}%, needs_confirmation: {needs_confirmation})")
                    elif confidence < 80 and needs_confirmation:
                        print(f"   ✓ Low confidence logic working (confidence: {confidence}%, needs_confirmation: {needs_confirmation})")
                    else:
                        print(f"   ❌ Confidence logic issue (confidence: {confidence}%, needs_confirmation: {needs_confirmation})")
                        high_conf_success = False
                else:
                    print(f"   ❌ Primary match missing fields: {missing_match_fields}")
                    high_conf_success = False
            else:
                print(f"   ❌ Missing response fields: {missing_fields}")
                high_conf_success = False
        
        # Test low confidence scenario (vague description)
        low_conf_success, low_conf_response = self.run_test(
            "Identify With Alternatives - Low Confidence", 
            "POST",
            "/songs/identify-with-alternatives",
            200,
            data={"description": "a song that goes la la la"}
        )
        
        if low_conf_success and isinstance(low_conf_response, dict):
            needs_confirmation = low_conf_response.get("needs_confirmation", False)
            alternatives = low_conf_response.get("alternatives", [])
            
            if needs_confirmation and len(alternatives) > 0:
                print(f"   ✓ Low confidence response includes alternatives ({len(alternatives)} options)")
                
                # Check alternatives structure
                first_alt = alternatives[0] if alternatives else {}
                alt_fields = ["song_id", "title", "artist", "confidence"]
                missing_alt_fields = [field for field in alt_fields if field not in first_alt]
                
                if not missing_alt_fields:
                    print(f"   ✓ Alternatives have correct structure")
                else:
                    print(f"   ❌ Alternatives missing fields: {missing_alt_fields}")
                    low_conf_success = False
            else:
                print(f"   ⚠️  Expected needs_confirmation=true with alternatives, got: needs_confirmation={needs_confirmation}, alternatives={len(alternatives)}")
        
        return high_conf_success and low_conf_success
    
    def test_confirm_selection_endpoint(self):
        """Test confirm-selection endpoint"""
        print("\n✅ CONFIRM SELECTION TESTS")
        
        success, response = self.run_test(
            "Confirm Song Selection",
            "POST",
            "/songs/confirm-selection?song_id=test_song_123",
            200
        )
        
        if success and isinstance(response, dict):
            if response.get("confirmed") == True and response.get("song_id") == "test_song_123":
                print(f"   ✓ Confirm selection working correctly")
            else:
                print(f"   ❌ Confirm selection response invalid: {response}")
                success = False
        
        return success
    
    def test_mock_data_functionality(self):
        """Test mock data functionality when USE_MOCK_DATA=true"""
        print("\n🎭 MOCK DATA FUNCTIONALITY TESTS")
        
        # First check current dev-status to see mock data setting
        dev_success, dev_response = self.run_test(
            "Check Mock Data Status",
            "GET", 
            "/dev-status",
            200
        )
        
        if dev_success:
            use_mock_data = dev_response.get("use_mock_data", False)
            print(f"   Current USE_MOCK_DATA setting: {use_mock_data}")
            
            if use_mock_data:
                print("   ✓ Mock data is enabled, testing instant response...")
                
                # Test that mock data returns instantly
                import time
                start_time = time.time()
                
                mock_success, mock_response = self.run_test(
                    "Mock Data Speed Test",
                    "POST",
                    "/songs/identify-with-alternatives", 
                    200,
                    data={"description": "Bohemian Rhapsody"}
                )
                
                end_time = time.time()
                response_time = end_time - start_time
                
                if mock_success:
                    if response_time < 2.0:  # Should be instant for mock data
                        print(f"   ✓ Mock data returned instantly ({response_time:.2f}s)")
                    else:
                        print(f"   ❌ Mock data took too long ({response_time:.2f}s), may be calling real API")
                        mock_success = False
                        
                    # Check if response contains mock data characteristics
                    primary = mock_response.get("primary_match", {})
                    song_id = primary.get("song_id", "")
                    if "mock_" in song_id:
                        print(f"   ✓ Response contains mock data identifier")
                    else:
                        print(f"   ⚠️  Response may not be using mock data (song_id: {song_id})")
                
                return mock_success
            else:
                print("   ⚠️  Mock data is disabled, skipping mock-specific tests")
                return True  # Not an error if mock data is disabled
        
        return False

    def test_audio_transcribe_endpoint(self):
        """Test audio transcribe endpoint without file"""
        # Test with missing file parameter
        success, response = self.run_test(
            "Audio Transcribe - Missing File",
            "POST",
            "/audio/transcribe",
            422  # Unprocessable Entity for missing required file
        )
        
        return success

    def test_invalid_endpoints(self):
        """Test invalid endpoints return 404"""
        invalid_endpoints = [
            "/nonexistent",
            "/api/invalid", 
            "/songs/invalid"
        ]
        
        results = []
        for endpoint in invalid_endpoints:
            success, _ = self.run_test(f"Invalid Endpoint - {endpoint}", "GET", endpoint, 404)
            results.append(success)
        
        return all(results)

def main():
    """Main test runner"""
    print("🚀 Starting HumLyrics API Tests")
    print("=" * 50)
    
    tester = HumLyricsAPITester()
    
    # Test basic endpoints
    print("\n📋 BASIC ENDPOINT TESTS")
    tester.test_root_endpoint()
    tester.test_dev_status()
    tester.test_packages_endpoint()
    
    # Test authentication
    print("\n🔐 AUTHENTICATION TESTS")
    tester.test_auth_me_unauthorized()
    
    # Test protected endpoints
    print("\n🛡️  PROTECTED ENDPOINT TESTS") 
    tester.test_protected_endpoints_unauthorized()
    
    # Test demo endpoints
    tester.test_demo_endpoints()
    
    # NEW FEATURE TESTS
    print("\n🆕 NEW FEATURE TESTS")
    tester.test_identify_with_alternatives_endpoint()
    tester.test_confirm_selection_endpoint()
    tester.test_mock_data_functionality()
    
    # Test audio transcription
    print("\n🎤 AUDIO TRANSCRIPTION TESTS")
    tester.test_audio_transcribe_endpoint()
    
    # Test invalid endpoints
    print("\n❌ INVALID ENDPOINT TESTS")
    tester.test_invalid_endpoints()
    
    # Print final results
    print("\n" + "=" * 50)
    print(f"📊 FINAL RESULTS: {tester.tests_passed}/{tester.tests_run} tests passed")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed!")
        return 0
    else:
        failure_rate = ((tester.tests_run - tester.tests_passed) / tester.tests_run) * 100
        print(f"⚠️  {failure_rate:.1f}% failure rate")
        return 1

if __name__ == "__main__":
    sys.exit(main())