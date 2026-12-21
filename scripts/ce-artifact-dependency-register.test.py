import importlib.util
import pathlib
import unittest
spec=importlib.util.spec_from_file_location("dep",pathlib.Path(__file__).with_name("ce-artifact-dependency-register.py"))
m=importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)
class ReferenceTests(unittest.TestCase):
    def test_classes(self):
        for kind,value,target,expected in [
            ("import","./x","src/x.ts","RESOLVED_INTERNAL"),
            ("import","./x",None,"UNRESOLVED_INTERNAL_CANDIDATE"),
            ("import","@/x",None,"UNRESOLVED_INTERNAL_CANDIDATE"),
            ("import","react",None,"PACKAGE_OR_ALIAS_CANDIDATE"),
            ("dependencies","react",None,"DECLARED_PACKAGE_CANDIDATE"),
            ("link","https://example.org",None,"EXTERNAL_URI_CANDIDATE"),
            ("uses","./action",None,"UNRESOLVED_INTERNAL_CANDIDATE"),
            ("uses","actions/checkout@sha",None,"EXTERNAL_ACTION_CANDIDATE"),
            ("python","os",None,"PYTHON_MODULE_REVIEW"),
            ("$ref","schema.json",None,"REFERENCE_REVIEW"),
        ]:
            with self.subTest(kind=kind,value=value):
                self.assertEqual(m.reference_class(kind,value,target),expected)
if __name__=="__main__":
    unittest.main()
